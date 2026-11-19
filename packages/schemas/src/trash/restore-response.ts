import { z } from "zod";

export const RestoreResponse = z.object({ restored: z.number().int().nonnegative() });
export type RestoreResponse = z.infer<typeof RestoreResponse>;
