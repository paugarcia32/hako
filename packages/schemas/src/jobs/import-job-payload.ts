import { z } from "zod";

export const ImportJobPayload = z.object({ importId: z.string().min(1) });
export type ImportJobPayload = z.infer<typeof ImportJobPayload>;
