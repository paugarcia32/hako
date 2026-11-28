import type { AssetRecord } from "./asset-record.js";

export type AssetsRepository = {
  find(id: string): AssetRecord | undefined;
  insert(asset: AssetRecord): void;
  listReleasedBefore(cutoff: Date): AssetRecord[];
  listIds(): string[];
  setPageCount(id: string, pageCount: number): void;
  setIndexVersion(id: string, version: number): void;
  delete(id: string): void;
};
