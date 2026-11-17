import type { TagRecord } from "./tag-record.js";
import type { TagWithCount } from "./tag-with-count.js";

export type TagsRepository = {
  findById(id: string): TagRecord | undefined;
  findByNames(names: string[]): TagRecord[];
  listWithCounts(): TagWithCount[];
  countItems(id: string): number;
  insert(tag: TagRecord): void;
  save(tag: TagRecord): void;
  delete(id: string): void;
};
