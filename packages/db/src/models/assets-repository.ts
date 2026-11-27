import type { AssetRecord } from "./asset-record.js";

export type AssetsRepository = {
  find(id: string): AssetRecord | undefined;
  insert(asset: AssetRecord): void;
  // Assets no item points at, released (or created, if never used) before `cutoff`.
  listReleasedBefore(cutoff: Date): AssetRecord[];
  // Every asset id with a row, to find files on disk that lost theirs.
  listIds(): string[];
  setPageCount(id: string, pageCount: number): void;
  setIndexVersion(id: string, version: number): void;
  delete(id: string): void;
};
