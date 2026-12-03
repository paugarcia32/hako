import type { HttpResponse } from "./http-response.js";

export type SentResponse = {
  res: HttpResponse;
  url: URL;
  redirects: number;
  permanent: boolean;
};
