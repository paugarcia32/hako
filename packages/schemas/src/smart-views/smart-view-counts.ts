import { z } from "zod";

export const SmartViewCounts = z.record(z.string(), z.number().int());
export type SmartViewCounts = z.infer<typeof SmartViewCounts>;
