import type { DeletionPage } from "./deletion-page.js";
import type { DeletionRecord } from "./deletion-record.js";
import type { ItemTitle } from "./item-title.js";
import type { NewDeletion } from "./new-deletion.js";
import type { TrashPageQuery } from "./trash-page-query.js";
import type { TrashedItemPage } from "./trashed-item-page.js";
import type { TrashedItemRecord } from "./trashed-item-record.js";
import type { TrashedProjectRecord } from "./trashed-project-record.js";

export type TrashRepository = {
  insertDeletion(deletion: NewDeletion): void;
  findDeletion(id: string): DeletionRecord | undefined;
  // Deletions that still hold items or a project, newest first.
  listDeletions(query: TrashPageQuery): DeletionPage;
  listItems(deletionId: string, query: TrashPageQuery): TrashedItemPage;
  // The newest `perDeletion` items of each deletion, all in one query, newest first.
  listPreviews(deletionIds: string[], perDeletion: number): TrashedItemRecord[];
  findItem(id: string): TrashedItemRecord | undefined;
  findItemTitles(ids: string[]): ItemTitle[];
  findItems(ids: string[]): TrashedItemRecord[];
  findItemByNormalizedUrl(urlNormalized: string): TrashedItemRecord | undefined;
  findFileBySha256(sha256: string): TrashedItemRecord | undefined;
  itemIdsInDeletions(deletionIds: string[]): string[];
  deletionIdsCreatedBefore(cutoff: Date): string[];
  allItemIds(): string[];
  countItems(): number;
  countItemsInDeletionsCreatedBefore(cutoff: Date): number;
  // Returns the ids that were live and are now trashed.
  trash(ids: string[], deletionId: string, at: Date): string[];
  restore(ids: string[]): void;
  purge(ids: string[]): void;
  findProject(id: string): TrashedProjectRecord | undefined;
  trashProject(id: string, deletionId: string, at: Date): void;
  restoreProject(id: string, name: string, at: Date): void;
  projectIdsInDeletions(deletionIds: string[]): string[];
  allProjectIds(): string[];
  purgeProjects(ids: string[]): void;
  // Deletions holding neither items nor a project.
  deleteEmptyDeletions(): number;
};
