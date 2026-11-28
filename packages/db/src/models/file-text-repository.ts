import type { FileTextPage } from "./file-text-page.js";

export type FileTextRepository = {
  listForAsset(assetId: string): FileTextPage[];
  replaceForAsset(assetId: string, pages: FileTextPage[]): void;
  upsertPages(assetId: string, pages: FileTextPage[]): void;
  listItemIdsIndexedBefore(version: number): string[];
};
