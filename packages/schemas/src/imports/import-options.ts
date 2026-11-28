import { z } from "zod";
import { ItemStatus } from "../items/item-status.js";

export const ImportOptions = z.object({
  // `merge` adds the file's tags to an item already in Hako, and its project and note when it has none.
  duplicates: z.enum(["skip", "merge"]).default("skip"),
  // `projects`: top-level folder → project, deeper folders → tags.
  folders: z.enum(["projects", "tags", "ignore"]).default("projects"),
  projectId: z.string().min(1).optional(),
  extraTag: z.string().trim().min(1).max(100).optional(),
  defaultStatus: ItemStatus.default("inbox"),
  fetch: z.boolean().default(true),
});
export type ImportOptions = z.infer<typeof ImportOptions>;
