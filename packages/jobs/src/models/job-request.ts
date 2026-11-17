import type { JsonValue } from "@hako/db";

export type JobRequest = {
  type: string;
  payload: JsonValue;
  dedupeKey?: string;
  runAt?: Date;
  maxAttempts?: number;
};
