import { z } from "zod";
import { TagDuplicateReason } from "./tag-duplicate-reason.js";
import { TagSummary } from "./tag-summary.js";

export const TagDuplicate = z.object({
  from: TagSummary,
  to: TagSummary,
  reason: TagDuplicateReason,
});
export type TagDuplicate = z.infer<typeof TagDuplicate>;
