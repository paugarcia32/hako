import { z } from "zod";
import { ImportEntryOutcome } from "./import-entry-outcome.js";

export const maxImportEntryPageSize = 100;

export const ImportEntryQuery = z.object({
  outcome: ImportEntryOutcome.optional(),
  cursor: z.string().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(maxImportEntryPageSize).optional(),
});
export type ImportEntryQuery = z.infer<typeof ImportEntryQuery>;
