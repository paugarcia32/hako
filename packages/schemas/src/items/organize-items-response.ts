import { z } from "zod";

export const OrganizeItemsResponse = z.object({
  updated: z.array(z.string()),
  ignored: z.array(z.string()),
});
export type OrganizeItemsResponse = z.infer<typeof OrganizeItemsResponse>;
