export const jobTargetKinds = ["item", "feed", "import", "export", "none"] as const;
export type JobTargetKind = (typeof jobTargetKinds)[number];
