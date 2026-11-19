import type { TagDismissal } from "./tag-dismissal.js";
import type { TagLink } from "./tag-link.js";
import type { TagRecord } from "./tag-record.js";
import type { TagStatus } from "./tag-status.js";
import type { TagWithStats } from "./tag-with-stats.js";

export type TagsRepository = {
  findById(id: string): TagRecord | undefined;
  findByIds(ids: string[]): TagRecord[];
  findByNames(names: string[]): TagRecord[];
  listWithStats(): TagWithStats[];
  findWithStats(id: string): TagWithStats | undefined;
  listItemIds(id: string): string[];
  listLinks(id: string): TagLink[];
  liveItemIds(ids: string[]): string[];
  insertLinks(id: string, links: TagLink[]): void;
  addLinks(id: string, itemIds: string[], createdAt: Date): void;
  removeLinks(id: string, itemIds: string[]): void;
  insert(tag: TagRecord): void;
  save(tag: TagRecord): void;
  setStatus(ids: string[], status: TagStatus, updatedAt: Date): void;
  delete(id: string): void;
  listDismissals(): TagDismissal[];
  insertDismissal(dismissal: TagDismissal, createdAt: Date): void;
  deleteDismissal(dismissal: TagDismissal): void;
};
