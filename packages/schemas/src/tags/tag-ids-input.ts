import { z } from "zod";

export const TagIdsInput = z.object({ ids: z.array(z.string().min(1)).min(1).max(1000) });
export type TagIdsInput = z.infer<typeof TagIdsInput>;
