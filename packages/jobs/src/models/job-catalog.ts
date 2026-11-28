import type { JobRecord, Repositories } from "@hako/db";
import type { JobHookName } from "./job-hook-name.js";

export type JobCatalog = {
  workers: number;
  userTypes(): string[];
  isCancellable(type: string): boolean;
  runHook(name: JobHookName, job: JobRecord, repos: Repositories): void;
};
