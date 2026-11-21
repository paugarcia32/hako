import type { ZipEntryWriter } from "./zip-entry-writer.js";
import type { ZipFileOptions } from "./zip-file-options.js";

export type ZipWriter = {
  addFile: (name: string, bytes: Uint8Array, options: ZipFileOptions) => Promise<void>;
  // Only one entry can be open at a time; close it before adding the next file.
  openFile: (name: string, options: ZipFileOptions) => ZipEntryWriter;
  finish: () => Promise<void>;
};
