export const importStatuses = [
  "reading",
  "ready",
  "running",
  "done",
  "failed",
  "cancelled",
] as const;
export type ImportStatus = (typeof importStatuses)[number];
