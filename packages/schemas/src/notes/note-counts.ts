import { z } from "zod";

export const NoteCounts = z.object({
  mine: z.boolean(),
  agents: z.number().int().nonnegative(),
});
export type NoteCounts = z.infer<typeof NoteCounts>;
