import type { JsonValue, Repositories } from "@hako/db";
import type { JobContext } from "./job-context.js";
import type { JobFailure } from "./job-failure.js";
import type { JobHookName } from "./job-hook-name.js";
import type { JobRequest } from "./job-request.js";
import type { JobVisibility } from "./job-visibility.js";

export type RegisteredHandler = {
  visibility: JobVisibility;
  cancellable: boolean;
  run(payload: JsonValue, ctx: JobContext): Promise<void>;
  onFailed(payload: JsonValue, failure: JobFailure, repos: Repositories, ctx: JobContext): void;
  next(payload: JsonValue, ctx: JobContext): JobRequest | undefined;
  hook(name: JobHookName, payload: JsonValue, repos: Repositories): void;
};
