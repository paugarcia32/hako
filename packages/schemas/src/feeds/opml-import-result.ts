import { z } from "zod";

export const maxOpmlOutlines = 1000;

export const OpmlImportResult = z.object({
  added: z.number().int().nonnegative(),
  existing: z.number().int().nonnegative(),
  invalid: z.array(z.object({ url: z.string(), reason: z.string() })),
});
export type OpmlImportResult = z.infer<typeof OpmlImportResult>;
