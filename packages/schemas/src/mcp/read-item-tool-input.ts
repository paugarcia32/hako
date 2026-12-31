import { z } from "zod";

export const ReadItemToolInput = z.object({
  id: z.string().min(1),
  part: z.enum(["text", "notes"]).default("text"),
  from: z.number().int().min(1).optional().describe("First section or PDF page to read"),
  to: z.number().int().min(1).optional().describe("Last one; `from` alone reads just that one"),
  offset: z
    .number()
    .int()
    .min(0)
    .optional()
    .describe("Characters to skip, as given by the previous answer when it was cut"),
});
export type ReadItemToolInput = z.infer<typeof ReadItemToolInput>;
