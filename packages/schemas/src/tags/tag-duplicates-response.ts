import { z } from "zod";
import { TagDuplicate } from "./tag-duplicate.js";

export const TagDuplicatesResponse = z.object({ duplicates: z.array(TagDuplicate) });
export type TagDuplicatesResponse = z.infer<typeof TagDuplicatesResponse>;
