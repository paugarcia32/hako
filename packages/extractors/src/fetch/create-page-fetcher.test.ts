import { createServer, type RequestListener } from "node:http";
import { gzipSync } from "node:zlib";
import { AppError } from "@hako/errors";
import { describe, expect, it, onTestFinished } from "vitest";
import type { HttpRequest } from "../models/http-request.js";
import type { HttpResponse } from "../models/http-response.js";
import type { HttpTransport } from "../models/http-transport.js";
import type { ResolveHost } from "../models/resolve-host.js";
import {
  createFeedFetcher,
  createGuardedFetch,
  createImageFetcher,
  createJsonFetcher,
  createPageFetcher,
} from "./create-page-fetcher.js";
import { ServedFileError } from "./served-file-error.js";

async function localServer(handler: RequestListener): Promise<string> {
  const server = createServer(handler);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  onTestFinished(
    () =>
      new Promise<void>((resolve) => {
        server.closeAllConnections();
        server.close(() => resolve());
      }),
  );
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("server has no port");
  return `http://127.0.0.1:${address.port}`;
}

// Local test servers live on 127.0.0.1, so these tests turn the private-address guard off.
const localFetcher = (
  options: { maxBytes?: number; maxFileBytes?: number; timeoutMs?: number } = {},
) => createPageFetcher({ allowPrivate: true, ...options });

const fakeDns =
  (table: Record<string, string[]>): ResolveHost =>
  async (host) =>
    table[host] ?? [];

function fakeResponse(status: number, headers: Record<string, string>, body = ""): HttpResponse {
  return {
    status,
    header: (name) => headers[name.toLowerCase()],
    body: (async function* () {
      yield new TextEncoder().encode(body);
    })(),
    discard: () => {},
  };
}

describe("fetchPage", () => {
  it("returns the HTML of the final page after redirects", async () => {
    const base = await localServer((req, res) => {
      if (req.url === "/old") {
        res.writeHead(301, { Location: "/new" }).end();
        return;
      }
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }).end("<p>Hola ñ</p>");
    });

    const page = await localFetcher()(`${base}/old`);

    expect(page).toEqual({ url: `${base}/new`, html: "<p>Hola ñ</p>" });
  });

  it("decodes the charset from the header or the meta tag, and gzip bodies", async () => {
    const latin1 = Buffer.from('<meta charset="iso-8859-1"><p>caf\xe9</p>', "latin1");
    const base = await localServer((req, res) => {
      if (req.url === "/meta") res.writeHead(200, { "Content-Type": "text/html" }).end(latin1);
      else {
        res
          .writeHead(200, {
            "Content-Type": "text/html; charset=utf-8",
            "Content-Encoding": "gzip",
          })
          .end(gzipSync("<p>zipped é</p>"));
      }
    });

    expect((await localFetcher()(`${base}/meta`)).html).toContain("café");
    expect((await localFetcher()(`${base}/gzip`)).html).toBe("<p>zipped é</p>");
  });

  it("asks for compressed pages, as browsers do", async () => {
    let accepted: string | undefined;
    const base = await localServer((req, res) => {
      accepted = req.headers["accept-encoding"];
      res.writeHead(200, { "Content-Type": "text/html" }).end("<p>ok</p>");
    });

    await localFetcher()(`${base}/`);

    expect(accepted).toBe("gzip, deflate, br");
  });

  it("sends a browser User-Agent, or the one the caller asks for", async () => {
    const agents: (string | undefined)[] = [];
    const base = await localServer((req, res) => {
      agents.push(req.headers["user-agent"]);
      res.writeHead(200, { "Content-Type": "text/html" }).end("<p>ok</p>");
    });

    await localFetcher()(`${base}/`);
    await localFetcher()(`${base}/`, { userAgent: "Hako/1.0" });

    expect(agents[0]).toMatch(/^Mozilla\/5\.0 .* Chrome\//);
    expect(agents[1]).toBe("Hako/1.0");
  });

  it.each([
    [404, "fetch_http_4xx", false],
    [410, "fetch_http_4xx", false],
    [403, "fetch_http_4xx", false],
    [429, "fetch_rate_limited", true],
    [503, "fetch_http_5xx", true],
  ])("maps HTTP %i to %s (retryable: %s)", async (status, code, retryable) => {
    const base = await localServer((_req, res) => res.writeHead(status).end());

    await expect(localFetcher()(base)).rejects.toMatchObject({ code, retryable });
  });

  it("reports the HTTP status and host of a refused page as public details", async () => {
    const base = await localServer((_req, res) => res.writeHead(403).end());

    const err = await localFetcher()(`${base}/private`).catch((e: unknown) => e);

    expect(err).toBeInstanceOf(AppError);
    if (err instanceof AppError) {
      expect(err.publicDetails()).toEqual({ httpStatus: 403, host: "127.0.0.1" });
    }
  });

  it("reports a host name that does not resolve as a retryable DNS error with its host", async () => {
    const unresolvable: ResolveHost = async () => {
      throw Object.assign(new Error("getaddrinfo ENOTFOUND"), { code: "ENOTFOUND" });
    };
    const fetchPage = createPageFetcher({ allowPrivate: false, resolveHost: unresolvable });

    const err = await fetchPage("http://wiki.home.lan/runbooks").catch((e: unknown) => e);

    expect(err).toMatchObject({ code: "fetch_dns", retryable: true });
    if (err instanceof AppError) expect(err.publicDetails()).toEqual({ host: "wiki.home.lan" });
  });

  it("reports a host name without addresses as a DNS error", async () => {
    const fetchPage = createPageFetcher({ allowPrivate: false, resolveHost: fakeDns({}) });

    await expect(fetchPage("https://nowhere.example/")).rejects.toMatchObject({
      code: "fetch_dns",
    });
  });

  it("refuses content that is not HTML", async () => {
    const base = await localServer((_req, res) =>
      res.writeHead(200, { "Content-Type": "application/pdf" }).end("%PDF-1.7"),
    );

    await expect(localFetcher()(base)).rejects.toMatchObject({
      code: "fetch_unsupported_type",
      retryable: false,
    });
  });

  it("hands up the bytes of a file the URL serves, once, when files are accepted", async () => {
    let requests = 0;
    const base = await localServer((_req, res) => {
      requests++;
      res.writeHead(200, { "Content-Type": "application/pdf" }).end("%PDF-1.7 body");
    });

    const error = await localFetcher({ maxFileBytes: 1000 })(`${base}/paper.pdf`).catch((e) => e);
    expect(error).toBeInstanceOf(ServedFileError);
    expect(new TextDecoder().decode(error.file.bytes)).toBe("%PDF-1.7 body");
    expect(error.file.url).toBe(`${base}/paper.pdf`);
    expect(requests).toBe(1);
  });

  it("keeps a served file within the file limit", async () => {
    const base = await localServer((_req, res) => {
      res.writeHead(200, { "Content-Type": "application/pdf" }).end("x".repeat(2000));
    });
    await expect(localFetcher({ maxFileBytes: 1000 })(base)).rejects.toMatchObject({
      code: "fetch_too_large",
    });
  });

  it("still refuses SVG as a served file", async () => {
    const base = await localServer((_req, res) => {
      res.writeHead(200, { "Content-Type": "image/svg+xml" }).end("<svg/>");
    });
    await expect(localFetcher({ maxFileBytes: 1000 })(base)).rejects.toMatchObject({
      code: "fetch_unsupported_type",
    });
  });

  it("refuses bodies over the size limit, with or without a content-length", async () => {
    const base = await localServer((req, res) => {
      res.writeHead(200, { "Content-Type": "text/html" });
      if (req.url === "/chunked") {
        res.write("x".repeat(600));
        res.end("x".repeat(600));
      } else res.end("x".repeat(2000));
    });
    const fetchPage = localFetcher({ maxBytes: 1000 });

    await expect(fetchPage(base)).rejects.toMatchObject({ code: "fetch_too_large" });
    await expect(fetchPage(`${base}/chunked`)).rejects.toMatchObject({ code: "fetch_too_large" });
  });

  it("gives up after too many redirects", async () => {
    const base = await localServer((req, res) => {
      const n = Number(req.url?.slice(1) || 0);
      res.writeHead(302, { Location: `/${n + 1}` }).end();
    });

    await expect(localFetcher()(base)).rejects.toMatchObject({
      code: "fetch_too_many_redirects",
      retryable: false,
    });
  });

  it("times out a slow site with a retryable error that says how long it waited", async () => {
    const base = await localServer(() => {});

    const err = await localFetcher({ timeoutMs: 100 })(base).catch((e: unknown) => e);

    expect(err).toMatchObject({ code: "fetch_timeout", retryable: true });
    if (err instanceof AppError) {
      expect(err.publicDetails()).toEqual({ host: "127.0.0.1", timeoutMs: 100 });
    }
  });

  it("reports an unreachable site as a retryable network error", async () => {
    const base = await localServer((_req, res) => res.end());
    const closedPort = base.replace(/:\d+$/, ":1");

    await expect(localFetcher()(closedPort)).rejects.toMatchObject({
      code: "fetch_network",
      retryable: true,
    });
  });
});

describe("fetchPage SSRF guard", () => {
  const guarded = (transport: HttpTransport, dns: Record<string, string[]> = {}) =>
    createPageFetcher({ allowPrivate: false, transport, resolveHost: fakeDns(dns) });
  const neverCalled: HttpTransport = () => {
    throw new Error("transport must not be called");
  };

  it.each([
    "http://127.0.0.1/",
    "http://10.0.0.8/admin",
    "http://192.168.1.1/",
    "http://172.16.5.4/",
    "http://169.254.169.254/latest/meta-data/",
    "http://[::1]/",
    "http://[::ffff:127.0.0.1]/",
    "http://[fd00::1]/",
    "http://0.0.0.0/",
  ])("refuses %s", async (url) => {
    await expect(guarded(neverCalled)(url)).rejects.toMatchObject({
      code: "fetch_blocked",
      retryable: false,
    });
  });

  it("refuses a host name that resolves to a private address", async () => {
    const fetchPage = guarded(neverCalled, { "intranet.example": ["93.184.216.34", "10.1.2.3"] });

    await expect(fetchPage("https://intranet.example/")).rejects.toMatchObject({
      code: "fetch_blocked",
    });
  });

  it("refuses localhost through the real resolver", async () => {
    const fetchPage = createPageFetcher({ allowPrivate: false, transport: neverCalled });

    await expect(fetchPage("http://localhost:3000/")).rejects.toMatchObject({
      code: "fetch_blocked",
    });
  });

  it("refuses a public page that redirects to a private address", async () => {
    const requested: string[] = [];
    const transport: HttpTransport = async ({ url }) => {
      requested.push(url.toString());
      return fakeResponse(302, { location: "http://internal.example/secrets" });
    };
    const fetchPage = guarded(transport, {
      "public.example": ["93.184.216.34"],
      "internal.example": ["192.168.0.10"],
    });

    await expect(fetchPage("https://public.example/go")).rejects.toMatchObject({
      code: "fetch_blocked",
    });
    expect(requested).toEqual(["https://public.example/go"]);
  });

  it("fetches a public address", async () => {
    const transport: HttpTransport = async () =>
      fakeResponse(200, { "content-type": "text/html" }, "<p>ok</p>");
    const fetchPage = guarded(transport, { "public.example": ["2606:2800:220:1::1"] });

    expect(await fetchPage("https://public.example/")).toEqual({
      url: "https://public.example/",
      html: "<p>ok</p>",
    });
  });

  it("allows private addresses when HAKO_FETCH_ALLOW_PRIVATE is on", async () => {
    const transport: HttpTransport = async () =>
      fakeResponse(200, { "content-type": "text/html" }, "<p>homelab</p>");
    const fetchPage = createPageFetcher({ allowPrivate: true, transport });

    expect((await fetchPage("http://192.168.1.20:8080/")).html).toBe("<p>homelab</p>");
  });

  it("refuses at connection time when the real transport resolves a private address", async () => {
    const base = await localServer((_req, res) => res.end("<p>should not be served</p>"));
    const port = new URL(base).port;
    let lookups = 0;
    const rebinding: ResolveHost = async () => {
      lookups++;
      return lookups === 1 ? ["93.184.216.34"] : ["127.0.0.1"];
    };
    const fetchPage = createPageFetcher({ allowPrivate: false, resolveHost: rebinding });

    await expect(fetchPage(`http://rebind.example:${port}/`)).rejects.toMatchObject({
      code: "fetch_blocked",
    });
  });
});

describe("fetchFeed", () => {
  const localFeedFetcher = () => createFeedFetcher({ allowPrivate: true });

  it("accepts feed content types and returns the validators", async () => {
    const base = await localServer((_req, res) => {
      res
        .writeHead(200, {
          "Content-Type": "application/rss+xml; charset=utf-8",
          ETag: '"v1"',
          "Last-Modified": "Tue, 17 Nov 2026 10:00:00 GMT",
        })
        .end("<rss/>");
    });

    const fetched = await localFeedFetcher()(`${base}/feed`);

    expect(fetched).toEqual({
      kind: "fetched",
      url: `${base}/feed`,
      redirectedPermanently: false,
      body: "<rss/>",
      contentType: "application/rss+xml",
      etag: '"v1"',
      lastModified: "Tue, 17 Nov 2026 10:00:00 GMT",
    });
  });

  it("sends If-None-Match and If-Modified-Since and reports a 304", async () => {
    const seen: Array<string | undefined> = [];
    const base = await localServer((req, res) => {
      seen.push(req.headers["if-none-match"], req.headers["if-modified-since"]);
      res.writeHead(304).end();
    });

    const fetched = await localFeedFetcher()(`${base}/feed`, {
      etag: '"v1"',
      lastModified: "Tue, 17 Nov 2026 10:00:00 GMT",
    });

    expect(fetched).toEqual({ kind: "not_modified" });
    expect(seen).toEqual(['"v1"', "Tue, 17 Nov 2026 10:00:00 GMT"]);
  });

  it.each([
    [301, true],
    [308, true],
    [302, false],
  ])("after a %i redirect, redirectedPermanently is %s", async (status, permanent) => {
    const base = await localServer((req, res) => {
      if (req.url === "/old") res.writeHead(status, { Location: "/new" }).end();
      else res.writeHead(200, { "Content-Type": "application/atom+xml" }).end("<feed/>");
    });

    const fetched = await localFeedFetcher()(`${base}/old`);

    expect(fetched).toMatchObject({ url: `${base}/new`, redirectedPermanently: permanent });
  });

  it("refuses content that is neither a feed nor HTML", async () => {
    const base = await localServer((_req, res) => {
      res.writeHead(200, { "Content-Type": "application/pdf" }).end("%PDF");
    });

    await expect(localFeedFetcher()(`${base}/file`)).rejects.toMatchObject({
      code: "fetch_unsupported_type",
    });
  });

  it("refuses a host name that resolves to a private address", async () => {
    const fetchFeed = createFeedFetcher({
      allowPrivate: false,
      resolveHost: fakeDns({ "intranet.example": ["192.168.1.2"] }),
    });

    await expect(fetchFeed("http://intranet.example/feed")).rejects.toMatchObject({
      code: "fetch_blocked",
    });
  });
});

describe("fetchJson", () => {
  it("parses JSON answers and refuses other content", async () => {
    const base = await localServer((req, res) => {
      if (req.url === "/data") {
        res.writeHead(200, { "Content-Type": "application/json" }).end('{"title":"Hi"}');
      } else res.writeHead(200, { "Content-Type": "text/html" }).end("<p>no</p>");
    });
    const fetchJson = createJsonFetcher({ allowPrivate: true });

    expect(await fetchJson(`${base}/data`)).toEqual({ title: "Hi" });
    await expect(fetchJson(`${base}/page`)).rejects.toMatchObject({
      code: "fetch_unsupported_type",
    });
  });

  it("refuses private addresses like pages do", async () => {
    const fetchJson = createJsonFetcher({ allowPrivate: false, resolveHost: fakeDns({}) });

    await expect(fetchJson("http://127.0.0.1/oembed")).rejects.toMatchObject({
      code: "fetch_blocked",
    });
  });
});

describe("fetchImage", () => {
  const imageFetcher = () => createImageFetcher({ allowPrivate: true });
  const codeOf = async (work: Promise<unknown>) =>
    work.then(
      () => undefined,
      (err: unknown) => (err instanceof AppError ? err.code : "not an AppError"),
    );

  it("returns the bytes of a raster image after redirects", async () => {
    const base = await localServer((req, res) => {
      if (req.url === "/old") res.writeHead(302, { Location: "/cover.png" }).end();
      else res.writeHead(200, { "Content-Type": "image/png" }).end(Buffer.from([1, 2, 3]));
    });

    const image = await imageFetcher()(`${base}/old`);

    expect(image.url).toBe(`${base}/cover.png`);
    expect([...image.bytes]).toEqual([1, 2, 3]);
  });

  it("refuses SVG, pages and responses without a type", async () => {
    const base = await localServer((req, res) => {
      if (req.url === "/a.svg")
        res.writeHead(200, { "Content-Type": "image/svg+xml" }).end("<svg/>");
      else if (req.url === "/page") res.writeHead(200, { "Content-Type": "text/html" }).end("<p/>");
      else res.writeHead(200).end("bytes");
    });

    expect(await codeOf(imageFetcher()(`${base}/a.svg`))).toBe("fetch_unsupported_type");
    expect(await codeOf(imageFetcher()(`${base}/page`))).toBe("fetch_unsupported_type");
    expect(await codeOf(imageFetcher()(`${base}/untyped`))).toBe("fetch_unsupported_type");
  });

  it("stops reading an image over 10 MB", async () => {
    const base = await localServer((_req, res) => {
      res.writeHead(200, { "Content-Type": "image/jpeg" });
      res.end(Buffer.alloc(10 * 1024 * 1024 + 1));
    });

    expect(await codeOf(imageFetcher()(`${base}/big.jpg`))).toBe("fetch_too_large");
  });

  it("refuses private addresses like page fetches", async () => {
    const fetcher = createImageFetcher({
      allowPrivate: false,
      resolveHost: fakeDns({ "cdn.example": ["10.0.0.5"] }),
    });

    expect(await codeOf(fetcher("https://cdn.example/a.png"))).toBe("fetch_blocked");
  });
});

describe("guarded fetch", () => {
  function recordingTransport(respond: (request: HttpRequest) => HttpResponse) {
    const requests: HttpRequest[] = [];
    const transport: HttpTransport = async (request) => {
      requests.push(request);
      return respond(request);
    };
    return { transport, requests };
  }

  it("sends POST bodies and headers through the transport and returns a standard Response", async () => {
    const { transport, requests } = recordingTransport(() =>
      fakeResponse(200, { "content-type": "application/json" }, '{"ok":true}'),
    );
    const guarded = createGuardedFetch({ allowPrivate: true, transport });

    const res = await guarded("https://www.youtube.com/youtubei/v1/player?prettyPrint=false", {
      method: "POST",
      headers: { "Content-Type": "application/json", "User-Agent": "test-agent" },
      body: JSON.stringify({ videoId: "abc" }),
    });

    expect(res.ok).toBe(true);
    expect(await res.json()).toEqual({ ok: true });
    expect(requests).toHaveLength(1);
    expect(requests[0]).toMatchObject({
      method: "POST",
      body: '{"videoId":"abc"}',
      headers: { "content-type": "application/json", "user-agent": "test-agent" },
    });
    expect(requests[0]?.url.href).toBe(
      "https://www.youtube.com/youtubei/v1/player?prettyPrint=false",
    );
  });

  it("sends the body of a real POST to a local server", async () => {
    const base = await localServer((req, res) => {
      const chunks: Buffer[] = [];
      req.on("data", (chunk: Buffer) => chunks.push(chunk));
      req.on("end", () => {
        res
          .writeHead(200, { "Content-Type": "text/plain" })
          .end(`${req.method} ${req.headers["content-length"]} ${Buffer.concat(chunks)}`);
      });
    });
    const guarded = createGuardedFetch({ allowPrivate: true });

    const res = await guarded(`${base}/x`, { method: "POST", body: "héllo" });

    expect(await res.text()).toBe("POST 6 héllo");
  });

  it("refuses private hosts and non-http URLs without sending anything", async () => {
    const { transport, requests } = recordingTransport(() => fakeResponse(200, {}, "x"));
    const guarded = createGuardedFetch({
      allowPrivate: false,
      resolveHost: fakeDns({
        "intranet.example": ["192.168.1.2"],
        "ok.example": ["93.184.216.34"],
      }),
      transport,
    });

    await expect(
      guarded("http://127.0.0.1/x", { method: "POST", body: "{}" }),
    ).rejects.toMatchObject({
      code: "fetch_blocked",
    });
    await expect(guarded("http://intranet.example/x")).rejects.toMatchObject({
      code: "fetch_blocked",
    });
    await expect(guarded("file:///etc/passwd")).rejects.toMatchObject({ code: "fetch_blocked" });
    expect(requests).toEqual([]);
    expect(await (await guarded("http://ok.example/x")).text()).toBe("x");
  });

  it("refuses methods other than GET and POST", async () => {
    const { transport, requests } = recordingTransport(() => fakeResponse(200, {}));
    const guarded = createGuardedFetch({ allowPrivate: true, transport });

    await expect(guarded("https://a.example/x", { method: "DELETE" })).rejects.toMatchObject({
      code: "fetch_blocked",
    });
    expect(requests).toEqual([]);
  });

  it("follows redirects for GET, checking the host of each hop", async () => {
    const { transport, requests } = recordingTransport((request) =>
      request.url.hostname === "a.example"
        ? fakeResponse(302, { location: "http://intranet.example/next" })
        : fakeResponse(200, {}, "arrived"),
    );
    const guarded = createGuardedFetch({
      allowPrivate: false,
      resolveHost: fakeDns({ "a.example": ["93.184.216.34"], "intranet.example": ["10.0.0.5"] }),
      transport,
    });

    await expect(guarded("http://a.example/x")).rejects.toMatchObject({ code: "fetch_blocked" });
    expect(requests).toHaveLength(1);

    const hop = recordingTransport((request) =>
      request.url.hostname === "a.example"
        ? fakeResponse(301, { location: "http://b.example/next" })
        : fakeResponse(200, {}, "arrived"),
    );
    const followed = createGuardedFetch({
      allowPrivate: false,
      resolveHost: fakeDns({ "a.example": ["93.184.216.34"], "b.example": ["93.184.216.35"] }),
      transport: hop.transport,
    });

    expect(await (await followed("http://a.example/x")).text()).toBe("arrived");
    expect(hop.requests.map((r) => r.url.href)).toEqual([
      "http://a.example/x",
      "http://b.example/next",
    ]);
  });

  it("returns the redirect of a POST instead of following it", async () => {
    const { transport, requests } = recordingTransport(() =>
      fakeResponse(302, { location: "http://elsewhere.example/" }),
    );
    const guarded = createGuardedFetch({ allowPrivate: true, transport });

    const res = await guarded("http://a.example/x", { method: "POST", body: "{}" });

    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("http://elsewhere.example/");
    expect(requests).toHaveLength(1);
  });

  it("returns error statuses as responses", async () => {
    const { transport } = recordingTransport(() => fakeResponse(404, {}, "nope"));
    const guarded = createGuardedFetch({ allowPrivate: true, transport });

    const res = await guarded("http://a.example/x");

    expect(res.ok).toBe(false);
    expect(res.status).toBe(404);
  });

  it("refuses bodies over the size limit", async () => {
    const { transport } = recordingTransport(() => fakeResponse(200, {}, "x".repeat(100)));
    const guarded = createGuardedFetch({ allowPrivate: true, transport, maxBytes: 10 });

    await expect(guarded("http://a.example/x")).rejects.toMatchObject({ code: "fetch_too_large" });
  });

  it("times out", async () => {
    const hanging: HttpTransport = ({ signal }) =>
      new Promise((_resolve, reject) => {
        signal.addEventListener("abort", () => reject(signal.reason));
      });
    const guarded = createGuardedFetch({ allowPrivate: true, transport: hanging, timeoutMs: 20 });

    await expect(guarded("http://a.example/x")).rejects.toMatchObject({ code: "fetch_timeout" });
  });
});
