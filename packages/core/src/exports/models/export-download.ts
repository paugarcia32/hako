import type { Readable } from "node:stream";

export type ExportDownload = {
  stream: Readable;
  filename: string;
  bytes: number;
  contentType: string;
};
