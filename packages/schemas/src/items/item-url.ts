import { z } from "zod";

export const ItemUrl = z.string().trim().min(1).max(2048);
export type ItemUrl = z.infer<typeof ItemUrl>;
