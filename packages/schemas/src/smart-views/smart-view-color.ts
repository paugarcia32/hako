import { z } from "zod";

// "neutral" plus the project-* palette of the design tokens.
export const smartViewColors = ["neutral", "slate", "teal", "sky", "rose", "sand", "moss"] as const;
export const SmartViewColor = z.enum(smartViewColors);
export type SmartViewColor = z.infer<typeof SmartViewColor>;
