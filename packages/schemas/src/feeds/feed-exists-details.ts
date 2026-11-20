import { z } from "zod";

export const FeedExistsDetails = z.object({ id: z.string() });
export type FeedExistsDetails = z.infer<typeof FeedExistsDetails>;
