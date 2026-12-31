import { z } from "zod";

export const ListFeedsToolInput = z.object({
  offset: z
    .number()
    .int()
    .min(0)
    .default(0)
    .describe("Feeds to skip, as given by the previous answer when it was cut"),
});
export type ListFeedsToolInput = z.infer<typeof ListFeedsToolInput>;
