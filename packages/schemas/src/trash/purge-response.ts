import { z } from "zod";

export const PurgeResponse = z.object({ purged: z.number().int().nonnegative() });
export type PurgeResponse = z.infer<typeof PurgeResponse>;
