import type { JobListGroup } from "@hako/db";

export type JobListFilter = {
  status: JobListGroup;
  type?: string;
  itemId?: string;
  batchId?: string;
  cursor?: string;
  limit?: number;
};
