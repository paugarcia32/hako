import { z } from "zod";

export const tagListFilters = ["all", "unused", "agents"] as const;
export const TagListFilter = z.enum(tagListFilters);
export type TagListFilter = z.infer<typeof TagListFilter>;
