import { z } from "zod";
import { ItemStatus } from "./item-status.js";

export const maxItemPageSize = 100;

export const ItemListQuery = z.object({
  status: ItemStatus.optional(),
  project: z.string().min(1).optional(),
  tag: z.string().trim().min(1).optional(),
  cursor: z.string().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(maxItemPageSize).optional(),
});
export type ItemListQuery = z.infer<typeof ItemListQuery>;
