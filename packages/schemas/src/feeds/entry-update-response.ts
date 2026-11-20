import { z } from "zod";

export const EntryUpdateResponse = z.object({ updated: z.number().int().nonnegative() });
export type EntryUpdateResponse = z.infer<typeof EntryUpdateResponse>;
