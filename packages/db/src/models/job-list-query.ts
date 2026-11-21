import type { JobCursor } from "./job-cursor.js";
import type { JobListGroup } from "./job-list-group.js";
import type { JobTargetKind } from "./job-target-kind.js";

export type JobListQuery = {
  types: string[];
  group: JobListGroup;
  type?: string;
  target?: { kind: JobTargetKind; id: string };
  batchId?: string;
  cursor?: JobCursor;
  limit: number;
  now: Date;
};
