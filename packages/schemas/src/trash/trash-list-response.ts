import { z } from "zod";
import { TrashEntry } from "./trash-entry.js";

export const TrashListResponse = z.object({
  deletions: z.array(TrashEntry),
  itemCount: z.number().int().nonnegative(),
  nextCursor: z.string().optional(),
});
export type TrashListResponse = z.infer<typeof TrashListResponse>;
