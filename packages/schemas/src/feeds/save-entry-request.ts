import { z } from "zod";

export const SaveEntryRequest = z.object({ projectId: z.string().min(1).optional() });
export type SaveEntryRequest = z.infer<typeof SaveEntryRequest>;
