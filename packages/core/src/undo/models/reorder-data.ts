import { z } from "zod";

export const ReorderData = z.object({
  ids: z.object({ from: z.array(z.string()), to: z.array(z.string()) }),
});
export type ReorderData = z.infer<typeof ReorderData>;
