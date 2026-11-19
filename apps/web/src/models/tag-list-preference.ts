import { TagListFilter, TagListSort } from "@hako/schemas";
import { z } from "zod";

export const TagListPreference = z.object({ filter: TagListFilter, sort: TagListSort });
export type TagListPreference = z.infer<typeof TagListPreference>;
