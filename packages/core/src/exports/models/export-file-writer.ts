import type { Writable } from "node:stream";

// A file being written to its `.tmp` path; `commit` moves it into place and returns its size.
export type ExportFileWriter = {
  writable: Writable;
  write(chunk: string | Uint8Array): Promise<void>;
  commit(): Promise<number>;
  discard(): Promise<void>;
};
