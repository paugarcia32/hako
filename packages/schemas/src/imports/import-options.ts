import { z } from "zod";
import { ItemStatus } from "../items/item-status.js";

export const ImportOptions = z.object({
  // `merge` adds the file's tags to an item already in Hako, its project when it has none and
  // its note when it has none.
  duplicates: z.enum(["skip", "merge"]).default("skip"),
  // `projects`: top-level folder → project, deeper folders → tags.
  folders: z.enum(["projects", "tags", "ignore"]).default("projects"),
  // Every item goes to this project; folders then only give tags (or nothing with `ignore`).
  projectId: z.string().min(1).optional(),
  extraTag: z.string().trim().min(1).max(100).optional(),
  // For entries whose file says nothing about their read state.
  defaultStatus: ItemStatus.default("inbox"),
  fetch: z.boolean().default(true),
});
export type ImportOptions = z.infer<typeof ImportOptions>;
