import { z } from "zod";

export const smartViewLayouts = ["list", "board"] as const;
export const SmartViewLayout = z.enum(smartViewLayouts);
export type SmartViewLayout = z.infer<typeof SmartViewLayout>;
