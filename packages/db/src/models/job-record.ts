import type { JobStatus } from "./job-status.js";
import type { JsonValue } from "./json-value.js";

export type JobRecord = {
  id: string;
  type: string;
  payload: JsonValue;
  dedupeKey?: string;
  status: JobStatus;
  attempts: number;
  maxAttempts: number;
  runAt: Date;
  lockedAt?: Date;
  lastError?: string;
  createdAt: Date;
  updatedAt: Date;
};
