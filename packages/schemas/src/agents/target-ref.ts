import { z } from "zod";

export const targetKinds = [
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

export const TargetRef = z.object({
  kind: z.enum(targetKinds),
  id: z.string(),
  name: z.string(),
  state: z.enum(targetStates),
});
export type TargetRef = z.infer<typeof TargetRef>;
