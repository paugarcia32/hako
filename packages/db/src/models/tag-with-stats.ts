import type { TagRecord } from "./tag-record.js";

export type TagWithStats = TagRecord & { itemCount: number; lastUsedAt?: Date };
