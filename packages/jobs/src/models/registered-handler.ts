import type { JsonValue } from "@hako/db";
import type { JobContext } from "./job-context.js";
import type { JobFailure } from "./job-failure.js";
import type { JobRequest } from "./job-request.js";

export type RegisteredHandler = {
  run(payload: JsonValue, ctx: JobContext): Promise<void>;
  onFailed(payload: JsonValue, failure: JobFailure, ctx: JobContext): void;
  next(payload: JsonValue, ctx: JobContext): JobRequest | undefined;
};
