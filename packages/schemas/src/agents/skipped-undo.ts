import { z } from "zod";

export const SkippedUndo = z.object({
  id: z.string(),
  label: z.string(),
  code: z.string(),
  message: z.string(),
});
export type SkippedUndo = z.infer<typeof SkippedUndo>;
