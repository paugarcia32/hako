export const exportStatuses = [
  "queued",
  "running",
  "done",
  "failed",
  "cancelled",
  "expired",
] as const;
export type ExportStatus = (typeof exportStatuses)[number];
