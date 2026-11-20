export type JobCounts = {
  running: number;
  queued: number;
  retrying: number;
  failed: number;
  byType: Record<string, { active: number; failed: number }>;
};
