import { z } from "zod";

export const ExportJobPayload = z.object({ exportId: z.string().min(1) });
export type ExportJobPayload = z.infer<typeof ExportJobPayload>;
