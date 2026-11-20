import { z } from "zod";

export const RefetchItemsResponse = z.object({
  refetched: z.array(z.string()),
  // Unknown or trashed ids.
  ignored: z.array(z.string()),
});
export type RefetchItemsResponse = z.infer<typeof RefetchItemsResponse>;
