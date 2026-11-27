import type { ImageSize } from "@hako/extractors";
import type { StoredEntry } from "../../common/models/stored-entry.js";

// The files of each asset, under `<dataDir>/assets/<assetId>/<size>.webp`.
export type AssetStore = {
  write(assetId: string, files: Record<ImageSize, Uint8Array>): Promise<void>;
  // undefined when there is no such file (unknown, swept, or not an asset id at all).
  read(assetId: string, size: ImageSize): Promise<Uint8Array<ArrayBuffer> | undefined>;
  // The original of a `file` asset, as uploaded: `<dataDir>/assets/<assetId>/file`.
  writeFile(assetId: string, bytes: Uint8Array): Promise<void>;
  readFile(assetId: string): Promise<Uint8Array<ArrayBuffer> | undefined>;
  remove(assetId: string): Promise<void>;
  list(): Promise<StoredEntry[]>;
};
