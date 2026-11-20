import { z } from "zod";

export const RefreshFeedPayload = z.object({ feedId: z.string().min(1) });
export type RefreshFeedPayload = z.infer<typeof RefreshFeedPayload>;
