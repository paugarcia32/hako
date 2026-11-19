import type { DeletionPage } from "./deletion-page.js";
import type { DeletionRecord } from "./deletion-record.js";
import type { TrashPageQuery } from "./trash-page-query.js";
import type { TrashedItemPage } from "./trashed-item-page.js";
import type { TrashedItemRecord } from "./trashed-item-record.js";

export type TrashRepository = {
  insertDeletion(deletion: DeletionRecord): void;
  findDeletion(id: string): DeletionRecord | undefined;
  // Deletions that still hold items, newest first.
  listDeletions(query: TrashPageQuery): DeletionPage;
  listItems(deletionId: string, query: TrashPageQuery): TrashedItemPage;
  findItem(id: string): TrashedItemRecord | undefined;
  findItems(ids: string[]): TrashedItemRecord[];
  findItemByNormalizedUrl(urlNormalized: string): TrashedItemRecord | undefined;
  itemIdsInDeletions(deletionIds: string[]): string[];
  deletionIdsCreatedBefore(cutoff: Date): string[];
  allItemIds(): string[];
  countItems(): number;
  countItemsInDeletionsCreatedBefore(cutoff: Date): number;
  // Returns the ids that were live and are now trashed.
  trash(ids: string[], deletionId: string, at: Date): string[];
  restore(ids: string[]): void;
  purge(ids: string[]): void;
  deleteEmptyDeletions(): number;
};
