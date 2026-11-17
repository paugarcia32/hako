import { z } from "zod";

export const ItemTitle = z.string().trim().min(1).max(500);
export type ItemTitle = z.infer<typeof ItemTitle>;
