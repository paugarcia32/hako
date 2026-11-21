import { z } from "zod";

export const CleanupExportsPayload = z.object({});
export type CleanupExportsPayload = z.infer<typeof CleanupExportsPayload>;
