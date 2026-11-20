import { z } from "zod";

export const PurgeFeedEntriesPayload = z.object({});
export type PurgeFeedEntriesPayload = z.infer<typeof PurgeFeedEntriesPayload>;
