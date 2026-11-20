import type { JobTarget, JsonValue } from "@hako/db";

export type JobRequest = {
  type: string;
  payload: JsonValue;
  dedupeKey?: string;
  target?: JobTarget;
  runAt?: Date;
  maxAttempts?: number;
};
