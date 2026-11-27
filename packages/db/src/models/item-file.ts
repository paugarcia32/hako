import type { FileKind } from "./file-kind.js";

// The original file of a file item (see the `file` assets).
export type ItemFile = {
  id: string;
  kind: FileKind;
  mimeType: string;
  bytes: number;
  pageCount?: number;
  // The URL the file was saved from, when it came from one.
  originUrl?: string;
};
