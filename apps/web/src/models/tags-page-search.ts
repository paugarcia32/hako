import { TagListFilter, TagListSort } from "@hako/schemas";
import { z } from "zod";

export const TagsPageSearch = z.object({
  filter: TagListFilter.optional().catch(undefined),
  sort: TagListSort.optional().catch(undefined),
  review: z.literal(true).optional().catch(undefined),
  create: z.literal(true).optional().catch(undefined),
});
export type TagsPageSearch = z.infer<typeof TagsPageSearch>;
