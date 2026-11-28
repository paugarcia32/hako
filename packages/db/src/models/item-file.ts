import type { FileKind } from "./file-kind.js";

export type ItemFile = {
  id: string;
  kind: FileKind;
  mimeType: string;
  bytes: number;
  pageCount?: number;
  originUrl?: string;
};
