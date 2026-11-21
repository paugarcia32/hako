export type HttpRequest = {
  url: URL;
  method: "GET" | "POST";
  headers: Record<string, string>;
  signal: AbortSignal;
  body?: string;
};
