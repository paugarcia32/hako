import { z } from "zod";

export const IndexItemPayload = z.object({ itemId: z.string().min(1) });
export type IndexItemPayload = z.infer<typeof IndexItemPayload>;
