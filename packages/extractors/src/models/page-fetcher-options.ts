import type { HttpTransport } from "./http-transport.js";
import type { ResolveHost } from "./resolve-host.js";

export type PageFetcherOptions = {
  allowPrivate: boolean;
  resolveHost?: ResolveHost;
  transport?: HttpTransport;
  timeoutMs?: number;
  maxBytes?: number;
  maxRedirects?: number;
};
