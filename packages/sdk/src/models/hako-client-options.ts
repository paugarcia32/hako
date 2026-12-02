import type { HakoAuth } from "./hako-auth.js";
import type { SendUpload } from "./upload-request.js";

export type HakoClientOptions = {
  baseUrl: string;
  auth: HakoAuth;
  fetch?: typeof fetch;
  // Used instead of fetch for uploads that report progress; without it they report none.
  sendUpload?: SendUpload;
};
