import { z } from "zod";

export const ProcessFilePayload = z.object({ itemId: z.string().min(1) });
export type ProcessFilePayload = z.infer<typeof ProcessFilePayload>;
