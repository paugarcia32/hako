import type { JobTarget, JsonValue } from "@hako/db";

export type JobRequest = {
  type: string;
  payload: JsonValue;
  dedupeKey?: string;
  target?: JobTarget;
  batchId?: string;
  // Default 0. Negative jobs never take the last free worker.
  priority?: number;
  runAt?: Date;
  maxAttempts?: number;
};
