import { fetchStatuses, itemTypes } from "@hako/db";
import { z } from "zod";

// Activity data of `item.content_set`: enough to put the previous text and fetch state back.
export const ItemContentSetData = z.object({
  previous: z
    .object({ contentMd: z.string(), wordCount: z.number(), extractedAt: z.number() })
    .optional(),
  wasEdited: z.boolean(),
  type: z.object({ from: z.enum(itemTypes), to: z.enum(itemTypes) }),
  fetchStatus: z.enum(fetchStatuses),
  fetchError: z.string().optional(),
  fetchedVia: z.string().optional(),
  // When the pasted text was stored; undo checks it is still the item's text.
  extractedAt: z.number(),
});
export type ItemContentSetData = z.infer<typeof ItemContentSetData>;
