import { z } from "zod";

export const maxRelatedItems = 20;
export const defaultRelatedItems = 5;

export const RelatedItemsQuery = z.object({
  limit: z.coerce.number().int().min(1).max(maxRelatedItems).optional(),
});
export type RelatedItemsQuery = z.infer<typeof RelatedItemsQuery>;
