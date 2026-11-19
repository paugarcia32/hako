import { z } from "zod";

export const PurgeTrashPayload = z.object({});
export type PurgeTrashPayload = z.infer<typeof PurgeTrashPayload>;
