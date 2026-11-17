import { z } from "zod";

export const FetchItemPayload = z.object({ itemId: z.string().min(1) });
export type FetchItemPayload = z.infer<typeof FetchItemPayload>;
