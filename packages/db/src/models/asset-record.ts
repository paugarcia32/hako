import type { AssetKind } from "./asset-kind.js";
import type { AssetSource } from "./asset-source.js";

export type AssetRecord = {
  id: string;
  itemId?: string;
  kind: AssetKind;
  source: AssetSource;
  originUrl?: string;
  mime: string;
  width: number;
  height: number;
  bytes: number;
  sha256: string;
  createdAt: Date;
  releasedAt?: Date;
};
