import { AppError } from "@hako/errors";
import { readLimited } from "../http/read-limited.js";
import { maxImageBytes } from "../images/image-limits.js";
import type { AcceptsType } from "../models/accepts-type.js";
import type { FetchApi } from "../models/fetch-api.js";
import type { FetchFeed } from "../models/fetch-feed.js";
import type { FetchImage } from "../models/fetch-image.js";
import type { FetchJson } from "../models/fetch-json.js";
import type { FetchPage } from "../models/fetch-page.js";
import type { FetchedFeed } from "../models/fetched-feed.js";
import type { HttpResponse } from "../models/http-response.js";
import type { PageFetcherOptions } from "../models/page-fetcher-options.js";
import type { ServedBytes } from "../models/served-bytes.js";
import type { ServedResponse } from "../models/served-response.js";
import { assertHostAllowed } from "./assert-host-allowed.js";
import { decodeHtml } from "./decode-html.js";
import { fetchError, hostOf } from "./fetch-error.js";
import { guardedLookup } from "./guarded-lookup.js";
import { createNodeHttpTransport } from "./node-http-transport.js";
import { resolveWithDns } from "./resolve-with-dns.js";
import { ServedFileError } from "./served-file-error.js";

const htmlTypes = new Set(["text/html", "application/xhtml+xml"]);
const feedTypes = new Set([
  "application/rss+xml",
  "application/atom+xml",
  "application/rdf+xml",
  "application/xml",
  "text/xml",
  "application/feed+json",
  "application/json",
]);
const htmlOrFeedTypes = new Set([...htmlTypes, ...feedTypes]);
const redirectStatuses = new Set([301, 302, 303, 307, 308]);
const permanentRedirectStatuses = new Set([301, 308]);

const pageHeaders = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36",
  Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "en;q=0.9,*;q=0.5",
};

const jsonTypes = new Set(["application/json", "application/feed+json", "text/json"]);

const jsonHeaders = { ...pageHeaders, Accept: "application/json;q=1,*/*;q=0.5" };

const imageHeaders = {
  ...pageHeaders,
  Accept: "image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8",
};

const feedHeaders = {
  ...pageHeaders,
  Accept:
    "application/rss+xml,application/atom+xml,application/feed+json,application/xml;q=0.9,text/xml;q=0.9,text/html;q=0.8,*/*;q=0.5",
};

function assertOk(res: HttpResponse, url: URL) {
  const { status } = res;
  if (status >= 200 && status < 300) return;
  res.discard();
  const details = { url: url.toString(), host: url.hostname, httpStatus: status };
  if (status === 429) throw fetchError("fetch_rate_limited", "The site is rate limiting", details);
  if (status >= 500) throw fetchError("fetch_http_5xx", "The site had an error", details);
  throw fetchError("fetch_http_4xx", "The site refused the page", details);
}

function mimeOf(res: HttpResponse): string | undefined {
  return res.header("content-type")?.split(";")[0]?.trim().toLowerCase();
}

function assertType(res: HttpResponse, accepts: AcceptsType) {
  const mime = mimeOf(res);
  if (!accepts(mime)) {
    res.discard();
    throw fetchError("fetch_unsupported_type", "This kind of file cannot be read yet", {
      contentType: mime,
    });
  }
}

const oneOf =
  (types: Set<string>): AcceptsType =>
  (mime) =>
    mime === undefined || types.has(mime);

// Files a saved URL may serve: their content is checked again by `sniffFileKind`. SVG is refused:
// it can carry scripts.
const isSavableFile: AcceptsType = (mime) =>
  mime !== undefined && !htmlTypes.has(mime) && mime !== "image/svg+xml";

// SVG is refused: it can carry scripts. A response without a type is no image either.
const isRasterImage: AcceptsType = (mime) =>
  mime?.startsWith("image/") === true && mime !== "image/svg+xml";

function errnoCode(err: unknown): string | undefined {
  if (!(err instanceof Error) || !("code" in err)) return undefined;
  return typeof err.code === "string" ? err.code : undefined;
}

const dnsErrnoCodes = new Set(["ENOTFOUND", "EAI_AGAIN", "EAI_NONAME", "EAI_FAIL"]);

function toFetchError(err: unknown, signal: AbortSignal, url: string, timeoutMs: number): AppError {
  if (err instanceof AppError) return err;
  const host = hostOf(url);
  if (signal.aborted) {
    return fetchError("fetch_timeout", "The site took too long", { url, host, timeoutMs }, err);
  }
  const code = errnoCode(err);
  if (code && dnsErrnoCodes.has(code)) {
    return fetchError("fetch_dns", "The host name could not be resolved", { url, host, code }, err);
  }
  return fetchError("fetch_network", "The site could not be reached", { url, host, code }, err);
}

function createFetcher(options: PageFetcherOptions) {
  const resolveHost = options.resolveHost ?? resolveWithDns;
  const transport =
    options.transport ??
    createNodeHttpTransport(options.allowPrivate ? undefined : guardedLookup(resolveHost));
  const timeoutMs = options.timeoutMs ?? 15_000;
  const maxBytes = options.maxBytes ?? 5 * 1024 * 1024;
  const maxRedirects = options.maxRedirects ?? 5;

  async function follow(
    start: URL,
    signal: AbortSignal,
    headers: Record<string, string>,
    accepts: AcceptsType,
    limit: number,
    fileLimit?: number,
  ): Promise<ServedBytes> {
    let url = start;
    let permanent = true;
    for (let redirects = 0; ; redirects++) {
      if (url.protocol !== "http:" && url.protocol !== "https:") {
        throw fetchError("fetch_blocked", "Only http and https pages can be fetched", {
          url: url.toString(),
        });
      }
      if (!options.allowPrivate) await assertHostAllowed(url.hostname, resolveHost);

      const res = await transport({ url, method: "GET", headers, signal });
      const location = redirectStatuses.has(res.status) ? res.header("location") : undefined;
      if (location !== undefined) {
        res.discard();
        if (redirects >= maxRedirects) {
          throw fetchError("fetch_too_many_redirects", "The page redirects too many times", {
            maxRedirects,
          });
        }
        permanent &&= permanentRedirectStatuses.has(res.status);
        url = new URL(location, url);
        continue;
      }
      if (res.status === 304) {
        res.discard();
        return { kind: "not_modified" };
      }

      assertOk(res, url);
      const mime = mimeOf(res);
      if (fileLimit !== undefined && !accepts(mime) && isSavableFile(mime)) {
        throw new ServedFileError({
          url: url.toString(),
          bytes: await readLimited(res, fileLimit),
        });
      }
      assertType(res, accepts);
      const bytes = await readLimited(res, limit);
      const served: ServedBytes = {
        kind: "body",
        url: url.toString(),
        redirectedPermanently: redirects > 0 && permanent,
        bytes,
      };
      const contentTypeHeader = res.header("content-type");
      if (contentTypeHeader) served.contentTypeHeader = contentTypeHeader;
      const contentType = mime;
      const etag = res.header("etag");
      const lastModified = res.header("last-modified");
      if (contentType) served.contentType = contentType;
      if (etag) served.etag = etag;
      if (lastModified) served.lastModified = lastModified;
      return served;
    }
  }

  async function fetchBytes(
    input: string,
    headers: Record<string, string>,
    accepts: AcceptsType,
    limit = maxBytes,
    fileLimit?: number,
  ): Promise<ServedBytes> {
    const signal = AbortSignal.timeout(timeoutMs);
    try {
      return await follow(new URL(input), signal, headers, accepts, limit, fileLimit);
    } catch (err) {
      throw toFetchError(err, signal, input, timeoutMs);
    }
  }

  async function fetchText(
    input: string,
    headers: Record<string, string>,
    accepts: AcceptsType,
    fileLimit?: number,
  ): Promise<ServedResponse> {
    const served = await fetchBytes(input, headers, accepts, maxBytes, fileLimit);
    if (served.kind === "not_modified") return served;
    const { bytes, contentTypeHeader, ...rest } = served;
    return { ...rest, text: decodeHtml(bytes, contentTypeHeader) };
  }

  return { fetchBytes, fetchText };
}

export function createPageFetcher(options: PageFetcherOptions): FetchPage {
  const { fetchText } = createFetcher(options);
  return async (input) => {
    const res = await fetchText(input, pageHeaders, oneOf(htmlTypes), options.maxFileBytes);
    // Page requests are never conditional, so a 304 here is a broken site.
    if (res.kind === "not_modified") {
      throw fetchError("fetch_http_4xx", "The site refused the page", {
        url: input,
        host: hostOf(input),
        httpStatus: 304,
      });
    }
    return { url: res.url, html: res.text };
  };
}

// For public JSON APIs (oEmbed, site APIs): same guard, timeout and size limit as pages.
export function createJsonFetcher(options: PageFetcherOptions): FetchJson {
  const { fetchText } = createFetcher(options);
  return async (input) => {
    const res = await fetchText(input, jsonHeaders, oneOf(jsonTypes));
    if (res.kind === "not_modified") {
      throw fetchError("fetch_http_4xx", "The site refused the request", {
        url: input,
        host: hostOf(input),
        httpStatus: 304,
      });
    }
    try {
      const parsed: unknown = JSON.parse(res.text);
      return parsed;
    } catch (err) {
      throw fetchError(
        "fetch_unsupported_type",
        "The answer is not valid JSON",
        { url: input },
        err,
      );
    }
  };
}

// Accepts feeds and HTML pages (discovery reads both) and sends conditional request headers.
export function createFeedFetcher(options: PageFetcherOptions): FetchFeed {
  const { fetchText } = createFetcher(options);
  return async (input, conditional = {}) => {
    const headers: Record<string, string> = { ...feedHeaders };
    if (conditional.etag) headers["If-None-Match"] = conditional.etag;
    if (conditional.lastModified) headers["If-Modified-Since"] = conditional.lastModified;
    const res = await fetchText(input, headers, oneOf(htmlOrFeedTypes));
    if (res.kind === "not_modified") return res;
    const { kind: _body, text, ...rest } = res;
    const fetched: FetchedFeed = { kind: "fetched", ...rest, body: text };
    return fetched;
  };
}

// Item images: same guard and timeout as pages, their own size limit, raster images only.
export function createImageFetcher(options: PageFetcherOptions): FetchImage {
  const { fetchBytes } = createFetcher(options);
  return async (input) => {
    const res = await fetchBytes(input, imageHeaders, isRasterImage, maxImageBytes);
    if (res.kind === "not_modified") {
      throw fetchError("fetch_http_4xx", "The site refused the image", {
        url: input,
        host: hostOf(input),
        httpStatus: 304,
      });
    }
    return { url: res.url, bytes: res.bytes };
  };
}

const echoedHeaders = ["content-type", "location"];

// A `fetch` for libraries that make their own API calls (Defuddle's YouTube extractor): same
// guard, timeout and size limit as pages. GET follows redirects; POST returns the redirect as is.
export function createGuardedFetch(options: PageFetcherOptions): FetchApi {
  const resolveHost = options.resolveHost ?? resolveWithDns;
  const transport =
    options.transport ??
    createNodeHttpTransport(options.allowPrivate ? undefined : guardedLookup(resolveHost));
  const timeoutMs = options.timeoutMs ?? 15_000;
  const maxBytes = options.maxBytes ?? 5 * 1024 * 1024;
  const maxRedirects = options.maxRedirects ?? 5;

  return async (input, init) => {
    const request = new Request(input, init);
    const method = request.method;
    if (method !== "GET" && method !== "POST") {
      throw fetchError("fetch_blocked", "Only GET and POST requests can be sent", { method });
    }
    const body = method === "POST" ? await request.text() : undefined;
    const headers = Object.fromEntries(request.headers);
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(timeoutMs)]);
    let url = new URL(request.url);
    try {
      for (let redirects = 0; ; redirects++) {
        if (url.protocol !== "http:" && url.protocol !== "https:") {
          throw fetchError("fetch_blocked", "Only http and https pages can be fetched", {
            url: url.toString(),
          });
        }
        if (!options.allowPrivate) await assertHostAllowed(url.hostname, resolveHost);

        const res = await transport({
          url,
          method,
          headers,
          signal,
          ...(body !== undefined && { body }),
        });
        const location = redirectStatuses.has(res.status) ? res.header("location") : undefined;
        if (location !== undefined && method === "GET") {
          res.discard();
          if (redirects >= maxRedirects) {
            throw fetchError("fetch_too_many_redirects", "The page redirects too many times", {
              maxRedirects,
            });
          }
          url = new URL(location, url);
          continue;
        }

        const responseHeaders = new Headers();
        for (const name of echoedHeaders) {
          const value = res.header(name);
          if (value !== undefined) responseHeaders.set(name, value);
        }
        const responseInit = { status: res.status, headers: responseHeaders };
        if (res.status === 204 || res.status === 205 || res.status === 304) {
          res.discard();
          return new Response(null, responseInit);
        }
        return new Response(await readLimited(res, maxBytes), responseInit);
      }
    } catch (err) {
      throw toFetchError(err, signal, url.toString(), timeoutMs);
    }
  };
}
