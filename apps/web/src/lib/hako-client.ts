import { createHakoClient } from "@hako/sdk";
import { xhrUpload } from "./xhr-upload.js";

export const hako = createHakoClient({
  baseUrl: window.location.origin,
  auth: { kind: "cookie" },
  sendUpload: xhrUpload,
});
