import { z } from "zod";

export const tagDuplicateReasons = ["alias", "normalized", "plural", "typo"] as const;
export const TagDuplicateReason = z.enum(tagDuplicateReasons);
export type TagDuplicateReason = z.infer<typeof TagDuplicateReason>;
