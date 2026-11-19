import { z } from "zod";
import { TagCreator } from "./tag-creator.js";
import { TagStatus } from "./tag-status.js";

export const TagSummary = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  createdBy: TagCreator,
  status: TagStatus,
  itemCount: z.number().int(),
  lastUsedAt: z.iso.datetime().optional(),
  createdAt: z.iso.datetime(),
});
export type TagSummary = z.infer<typeof TagSummary>;
