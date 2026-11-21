import type { FileKind } from "./file-kind.js";

// The original file of a file item (see the `file` assets).
export type ItemFile = {
  id: string;
  kind: FileKind;
  mime: string;
  bytes: number;
  pages?: number;
  // The URL the file was saved from, when it came from one.
  originUrl?: string;
};
