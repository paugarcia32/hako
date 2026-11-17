import { AppError } from "@hako/errors";
import type { FetchPage } from "../models/fetch-page.js";
import type { FetchedPage } from "../models/fetched-page.js";
import type { HttpResponse } from "../models/http-response.js";
import type { PageFetcherOptions } from "../models/page-fetcher-options.js";
import { assertHostAllowed } from "./assert-host-allowed.js";
import { decodeHtml } from "./decode-html.js";
import { fetchError } from "./fetch-error.js";
import { guardedLookup } from "./guarded-lookup.js";
import { createNodeHttpTransport } from "./node-http-transport.js";
import { resolveWithDns } from "./resolve-with-dns.js";

const htmlTypes = new Set(["text/html", "application/xhtml+xml"]);
const redirectStatuses = new Set([301, 302, 303, 307, 308]);

const requestHeaders = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36",
  Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "en;q=0.9,*;q=0.5",
};

function assertOk(res: HttpResponse, url: URL) {
  const { status } = res;
  if (status >= 200 && status < 300) return;
  res.discard();
  const details = { url: url.toString(), status };
  if (status === 429) throw fetchError("fetch_rate_limited", "The site is rate limiting", details);
  if (status >= 500) throw fetchError("fetch_http_5xx", "The site had an error", details);
  throw fetchError("fetch_http_4xx", "The site refused the page", details);
}

function assertHtml(res: HttpResponse) {
  const contentType = res.header("content-type");
  const mime = contentType?.split(";")[0]?.trim().toLowerCase();
  if (mime && !htmlTypes.has(mime)) {
    res.discard();
    // TODO(pdf): hand PDFs to a PDF extractor instead of refusing them.
    throw fetchError("fetch_unsupported_type", "This kind of file cannot be read yet", {
      contentType: mime,
    });
  }
}

async function readLimited(res: HttpResponse, maxBytes: number): Promise<Uint8Array> {
  const tooLarge = () => fetchError("fetch_too_large", "The page is too large", { maxBytes });
  if (Number(res.header("content-length") ?? 0) > maxBytes) {
    res.discard();
    throw tooLarge();
  }
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of res.body) {
    size += chunk.byteLength;
    if (size > maxBytes) {
      res.discard();
      throw tooLarge();
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

function errnoCode(err: unknown): string | undefined {
  if (!(err instanceof Error) || !("code" in err)) return undefined;
  return typeof err.code === "string" ? err.code : undefined;
}

function toFetchError(err: unknown, signal: AbortSignal, url: string): AppError {
  if (err instanceof AppError) return err;
  if (signal.aborted) return fetchError("fetch_timeout", "The site took too long", { url }, err);
  const code = errnoCode(err);
  return fetchError(
    "fetch_network",
    "The site could not be reached",
    { url, ...(code && { code }) },
    err,
  );
}

export function createPageFetcher(options: PageFetcherOptions): FetchPage {
  const resolveHost = options.resolveHost ?? resolveWithDns;
  const transport =
    options.transport ??
    createNodeHttpTransport(options.allowPrivate ? undefined : guardedLookup(resolveHost));
  const timeoutMs = options.timeoutMs ?? 15_000;
  const maxBytes = options.maxBytes ?? 5 * 1024 * 1024;
  const maxRedirects = options.maxRedirects ?? 5;

  async function follow(start: URL, signal: AbortSignal): Promise<FetchedPage> {
    let url = start;
    for (let redirects = 0; ; redirects++) {
      if (url.protocol !== "http:" && url.protocol !== "https:") {
        throw fetchError("fetch_blocked", "Only http and https pages can be fetched", {
          url: url.toString(),
        });
      }
      if (!options.allowPrivate) await assertHostAllowed(url.hostname, resolveHost);

      const res = await transport({ url, headers: requestHeaders, signal });
      const location = redirectStatuses.has(res.status) ? res.header("location") : undefined;
      if (location !== undefined) {
        res.discard();
        if (redirects >= maxRedirects) {
          throw fetchError("fetch_too_many_redirects", "The page redirects too many times", {
            maxRedirects,
          });
        }
        url = new URL(location, url);
        continue;
      }

      assertOk(res, url);
      assertHtml(res);
      const bytes = await readLimited(res, maxBytes);
      return { url: url.toString(), html: decodeHtml(bytes, res.header("content-type")) };
    }
  }

  return async (input) => {
    const signal = AbortSignal.timeout(timeoutMs);
    try {
      return await follow(new URL(input), signal);
    } catch (err) {
      throw toFetchError(err, signal, input);
    }
  };
}
