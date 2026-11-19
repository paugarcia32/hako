import { z } from "zod";

export const tagListSorts = ["most_used", "name", "recently_used", "newest"] as const;
export const TagListSort = z.enum(tagListSorts);
export type TagListSort = z.infer<typeof TagListSort>;
