import type { TagRecord } from "@hako/db";

export type ResolvedTags = {
  names: string[];
  existing: TagRecord[];
  missing: string[];
};
