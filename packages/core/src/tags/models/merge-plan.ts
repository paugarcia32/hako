import type { TagRecord } from "@hako/db";

export type MergePlan = { sources: TagRecord[]; target: TagRecord };
