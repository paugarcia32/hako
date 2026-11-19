import { z } from "zod";

export const SmartViewName = z.string().trim().min(1).max(100);
export type SmartViewName = z.infer<typeof SmartViewName>;
