import type { TagDuplicateReason } from "@hako/schemas";

export type TagDuplicatePair<T> = { from: T; to: T; reason: TagDuplicateReason };
