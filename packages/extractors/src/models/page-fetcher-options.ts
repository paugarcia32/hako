import type { HttpTransport } from "./http-transport.js";
import type { ResolveHost } from "./resolve-host.js";

export type PageFetcherOptions = {
  allowPrivate: boolean;
  resolveHost?: ResolveHost;
  transport?: HttpTransport;
  timeoutMs?: number;
  maxBytes?: number;
  // Pages only: a URL that serves a file instead of HTML (up to this size) throws `ServedFileError`; without it, `fetch_unsupported_type`.
  maxFileBytes?: number;
  maxRedirects?: number;
};
