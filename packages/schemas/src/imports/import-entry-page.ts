import { z } from "zod";
import { ImportEntry } from "./import-entry.js";

export const ImportEntryPage = z.object({
  entries: z.array(ImportEntry),
  nextCursor: z.string().optional(),
});
export type ImportEntryPage = z.infer<typeof ImportEntryPage>;
