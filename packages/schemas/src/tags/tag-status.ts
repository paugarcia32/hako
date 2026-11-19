import { z } from "zod";

export const tagStatuses = ["confirmed", "suggested"] as const;
export const TagStatus = z.enum(tagStatuses);
export type TagStatus = z.infer<typeof TagStatus>;
