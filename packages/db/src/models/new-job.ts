import type { JsonValue } from "./json-value.js";

export type NewJob = {
  id: string;
  type: string;
  payload: JsonValue;
  dedupeKey?: string;
  maxAttempts: number;
  runAt: Date;
  createdAt: Date;
};
