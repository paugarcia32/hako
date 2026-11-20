import { z } from "zod";
import { JobTargetKind } from "./job-target-kind.js";

// `title` and `url` are missing when the target no longer exists (e.g. a purged item).
export const JobTarget = z.object({
  kind: JobTargetKind,
  id: z.string().optional(),
  title: z.string().optional(),
  url: z.string().optional(),
  // The item only kept its link (its fetch is `limited`).
  limited: z.boolean().optional(),
});
export type JobTarget = z.infer<typeof JobTarget>;
