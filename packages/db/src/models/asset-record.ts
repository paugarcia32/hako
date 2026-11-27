import type { AssetKind } from "./asset-kind.js";
import type { AssetSource } from "./asset-source.js";
import type { FileKind } from "./file-kind.js";

export type AssetRecord = {
  id: string;
  itemId?: string;
  kind: AssetKind;
  source: AssetSource;
  originUrl?: string;
  mimeType: string;
  // `image` assets only.
  width?: number;
  height?: number;
  bytes: number;
  sha256: string;
  createdAt: Date;
  releasedAt?: Date;
  // `file` assets only.
  fileKind?: FileKind;
  pageCount?: number;
  indexVersion?: number;
};
