import { z } from "zod";

export const PurgeUserPayload = z.object({});
export type PurgeUserPayload = z.infer<typeof PurgeUserPayload>;
