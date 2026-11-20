import { z } from "zod";

export const FeedNotFoundDetails = z.object({
  checked: z.array(z.string()),
  homepageUrl: z.string().optional(),
});
export type FeedNotFoundDetails = z.infer<typeof FeedNotFoundDetails>;
