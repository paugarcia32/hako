import { z } from "zod";

const count = z.number().int().nonnegative();

// What reading the file found, before anything is created.
export const ImportPreviewCounts = z.object({
  total: count,
  new: count,
  existing: count,
  trashed: count,
  invalid: count,
  duplicateInFile: count,
});
export type ImportPreviewCounts = z.infer<typeof ImportPreviewCounts>;
