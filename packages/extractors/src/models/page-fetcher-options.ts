import type { HttpTransport } from "./http-transport.js";
import type { ResolveHost } from "./resolve-host.js";

export type PageFetcherOptions = {
  allowPrivate: boolean;
  resolveHost?: ResolveHost;
  transport?: HttpTransport;
  timeoutMs?: number;
  maxBytes?: number;
  // Pages only: when set, a URL that serves a file instead of HTML (up to this size) throws
  // `ServedFileError` with its bytes. Without it such a URL fails as `fetch_unsupported_type`.
  maxFileBytes?: number;
  maxRedirects?: number;
};
