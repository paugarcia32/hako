import { z } from "zod";
import { ItemStatus } from "../items/item-status.js";
import { ImportEntryOutcome } from "./import-entry-outcome.js";

export const ImportEntry = z.object({
  id: z.string(),
  position: z.number().int().nonnegative(),
  url: z.string(),
  title: z.string().optional(),
  folders: z.array(z.string()),
  tags: z.array(z.string()),
  addedAt: z.iso.datetime().optional(),
  status: ItemStatus.optional(),
  outcome: ImportEntryOutcome,
  itemId: z.string().optional(),
  errorCode: z.string().optional(),
});
export type ImportEntry = z.infer<typeof ImportEntry>;
