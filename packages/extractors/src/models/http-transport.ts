import type { HttpRequest } from "./http-request.js";
import type { HttpResponse } from "./http-response.js";

// Sends one request and never follows redirects; the page fetcher handles those.
export type HttpTransport = (request: HttpRequest) => Promise<HttpResponse>;
