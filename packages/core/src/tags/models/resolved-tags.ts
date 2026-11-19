import type { TagRecord } from "@hako/db";

export type ResolvedTags = {
  // As stored: the existing spelling for tags that already exist.
  names: string[];
  existing: TagRecord[];
  missing: string[];
};
