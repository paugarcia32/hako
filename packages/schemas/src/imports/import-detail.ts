import { z } from "zod";
import { ImportEntry } from "./import-entry.js";
import { ImportFolder } from "./import-folder.js";
import { ImportOptions } from "./import-options.js";
import { ImportSummary } from "./import-summary.js";

const count = z.number().int().nonnegative();

export const ImportDetail = ImportSummary.extend({
  folders: z.array(ImportFolder),
  topTags: z.array(z.object({ name: z.string(), count })),
  dropped: z.object({ favorites: count, highlights: count, private: count }),
  sample: z.array(ImportEntry),
  options: ImportOptions.optional(),
});
export type ImportDetail = z.infer<typeof ImportDetail>;
