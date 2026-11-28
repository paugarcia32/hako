import { fetchStatuses, itemTypes } from "@hako/db";
import { z } from "zod";

export const ItemContentSetData = z.object({
  previous: z
    .object({ contentMd: z.string(), wordCount: z.number(), extractedAt: z.number() })
    .optional(),
  wasEdited: z.boolean(),
  type: z.object({ from: z.enum(itemTypes), to: z.enum(itemTypes) }),
  fetchStatus: z.enum(fetchStatuses),
  fetchError: z.string().optional(),
  fetchedVia: z.string().optional(),
  extractedAt: z.number(),
});
export type ItemContentSetData = z.infer<typeof ItemContentSetData>;
