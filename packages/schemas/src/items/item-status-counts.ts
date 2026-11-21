import { z } from "zod";

export const ItemStatusCounts = z.object({
  all: z.number().int(),
  inbox: z.number().int(),
  read: z.number().int(),
  archived: z.number().int(),
});
export type ItemStatusCounts = z.infer<typeof ItemStatusCounts>;
