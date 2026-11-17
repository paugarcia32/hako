export type HttpRequest = {
  url: URL;
  headers: Record<string, string>;
  signal: AbortSignal;
};
