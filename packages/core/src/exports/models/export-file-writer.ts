import type { Writable } from "node:stream";

export type ExportFileWriter = {
  writable: Writable;
  write(chunk: string | Uint8Array): Promise<void>;
  commit(): Promise<number>;
  discard(): Promise<void>;
};
