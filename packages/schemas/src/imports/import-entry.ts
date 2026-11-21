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
  // The item in Hako: created, merged into, restored, or the existing one that was skipped.
  itemId: z.string().optional(),
  // Why it is `invalid`, `failed` or `skipped` (`duplicate_in_file`, `exists`, `url_invalid`…).
  errorCode: z.string().optional(),
});
export type ImportEntry = z.infer<typeof ImportEntry>;
