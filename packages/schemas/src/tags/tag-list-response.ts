import { z } from "zod";
import { TagSummary } from "./tag-summary.js";

export const TagListResponse = z.object({ tags: z.array(TagSummary) });
export type TagListResponse = z.infer<typeof TagListResponse>;
