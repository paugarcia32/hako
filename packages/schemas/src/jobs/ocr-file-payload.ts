import { z } from "zod";

export const OcrFilePayload = z.object({ itemId: z.string().min(1) });
export type OcrFilePayload = z.infer<typeof OcrFilePayload>;
