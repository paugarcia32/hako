import { z } from "zod";

export const jobTargetKinds = ["item", "feed", "import", "export", "none"] as const;
export const JobTargetKind = z.enum(jobTargetKinds);
export type JobTargetKind = z.infer<typeof JobTargetKind>;
