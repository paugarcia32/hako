import { z } from "zod";

export const targetTypes = [
  "item",
  "project",
  "tag",
  "smart_view",
  "feed",
  "feed_entry",
  "job",
  "import",
  "export",
  "trash",
  "settings",
] as const;

export const targetStates = ["live", "trashed", "missing"] as const;

// What an operation changed, as it is now: `missing` once it was deleted for good.
export const TargetRef = z.object({
  type: z.enum(targetTypes),
  id: z.string(),
  name: z.string(),
  state: z.enum(targetStates),
});
export type TargetRef = z.infer<typeof TargetRef>;
