import type { TagRecord } from "./tag-record.js";
import type { TagWithCount } from "./tag-with-count.js";

export type TagsRepository = {
  findById(id: string): TagRecord | undefined;
  findByNames(names: string[]): TagRecord[];
  listWithCounts(): TagWithCount[];
  countItems(id: string): number;
  listItemIds(id: string): string[];
  addLinks(id: string, itemIds: string[], createdAt: Date): void;
  insert(tag: TagRecord): void;
  save(tag: TagRecord): void;
  delete(id: string): void;
};
