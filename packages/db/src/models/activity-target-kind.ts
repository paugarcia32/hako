export const activityTargetKinds = [
  "item",
  "project",
  "tag",
  "smart_view",
  "trash",
  "settings",
  "feed",
  "feed_entry",
  "job",
  "import",
  "export",
] as const;
export type ActivityTargetKind = (typeof activityTargetKinds)[number];
