import { z } from "zod";

export const CleanupImportsPayload = z.object({});
export type CleanupImportsPayload = z.infer<typeof CleanupImportsPayload>;
