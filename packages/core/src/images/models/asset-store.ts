import type { ImageSize } from "@hako/extractors";
import type { StoredEntry } from "../../common/models/stored-entry.js";

export type AssetStore = {
  write(assetId: string, files: Record<ImageSize, Uint8Array>): Promise<void>;
  read(assetId: string, size: ImageSize): Promise<Uint8Array<ArrayBuffer> | undefined>;
  writeFile(assetId: string, bytes: Uint8Array): Promise<void>;
  readFile(assetId: string): Promise<Uint8Array<ArrayBuffer> | undefined>;
  remove(assetId: string): Promise<void>;
  list(): Promise<StoredEntry[]>;
};
