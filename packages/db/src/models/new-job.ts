import type { JobTarget } from "./job-target.js";
import type { JsonValue } from "./json-value.js";

export type NewJob = {
  id: string;
  type: string;
  payload: JsonValue;
  dedupeKey?: string;
  target?: JobTarget;
  batchId?: string;
  priority?: number;
  maxAttempts: number;
  runAt: Date;
  createdAt: Date;
};
