import { z } from "zod";

// `read_import` and `run_import` both work on one import.
export const ImportJobPayload = z.object({ importId: z.string().min(1) });
export type ImportJobPayload = z.infer<typeof ImportJobPayload>;
