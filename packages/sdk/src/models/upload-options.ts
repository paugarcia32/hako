import type { MutationOptions } from "./mutation-options.js";

export type UploadOptions = MutationOptions & {
  // Bytes sent so far; `total` is the whole request body.
  onProgress?(loaded: number, total: number): void;
};
