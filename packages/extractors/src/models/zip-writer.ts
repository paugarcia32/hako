import type { ZipFileOptions } from "./zip-file-options.js";

export type ZipWriter = {
  addFile: (name: string, bytes: Uint8Array, options: ZipFileOptions) => Promise<void>;
  finish: () => Promise<void>;
};
