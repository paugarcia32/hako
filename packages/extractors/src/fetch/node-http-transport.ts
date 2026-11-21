import http, { type IncomingMessage } from "node:http";
import https from "node:https";
import type { LookupFunction } from "node:net";
import type { Readable } from "node:stream";
import { pipeline } from "node:stream";
import zlib from "node:zlib";
import type { HttpTransport } from "../models/http-transport.js";

function decompressed(res: IncomingMessage): Readable {
  const encoding = res.headers["content-encoding"]?.trim().toLowerCase();
  const decoder =
    encoding === "gzip" || encoding === "x-gzip"
      ? zlib.createGunzip()
      : encoding === "deflate"
        ? zlib.createInflate()
        : encoding === "br"
          ? zlib.createBrotliDecompress()
          : undefined;
  if (!decoder) return res;
  // Errors reach the consumer through the destroyed decoder stream.
  return pipeline(res, decoder, () => {});
}

export function createNodeHttpTransport(lookup?: LookupFunction): HttpTransport {
  return ({ url, method, headers, signal, body }) =>
    new Promise((resolve, reject) => {
      const client = url.protocol === "https:" ? https : http;
      const req = client.request(
        url,
        {
          method,
          headers:
            body === undefined
              ? headers
              : { ...headers, "Content-Length": String(Buffer.byteLength(body)) },
          signal,
          ...(lookup && { lookup }),
        },
        (res) => {
          resolve({
            status: res.statusCode ?? 0,
            header(name) {
              const value = res.headers[name.toLowerCase()];
              return Array.isArray(value) ? value[0] : value;
            },
            body: decompressed(res),
            discard: () => res.destroy(),
          });
        },
      );
      req.on("error", reject);
      req.end(body);
    });
}
