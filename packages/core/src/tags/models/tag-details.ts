import type { TagWithStats } from "@hako/db";
import type { TagCreator } from "@hako/schemas";

export type TagDetails = TagWithStats & { creator: TagCreator };
