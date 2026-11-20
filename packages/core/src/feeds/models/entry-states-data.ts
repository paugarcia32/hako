import { z } from "zod";

const EntryStateData = z.object({
  id: z.string(),
  readAt: z.iso.datetime().optional(),
  outcome: z.enum(["none", "saved", "dismissed"]),
  outcomeAt: z.iso.datetime().optional(),
  itemId: z.string().optional(),
});

export const EntryStatesData = z.object({
  ids: z.array(z.string()),
  from: z.array(EntryStateData),
});
export type EntryStatesData = z.infer<typeof EntryStatesData>;
