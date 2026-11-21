import type { FileTextPage } from "./file-text-page.js";

export type FileTextRepository = {
  listForAsset(assetId: string): FileTextPage[];
  // Replaces all the text of the asset (a new read of the file drops its old OCR too).
  replaceForAsset(assetId: string, pages: FileTextPage[]): void;
  // Adds or replaces the given pages only.
  upsertPages(assetId: string, pages: FileTextPage[]): void;
  // Live file items whose text was chunked by an older chunker.
  listItemIdsIndexedBefore(version: number): string[];
};
