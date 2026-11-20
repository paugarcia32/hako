import type { JobRecord, Repositories } from "@hako/db";
import type { JobHookName } from "./job-hook-name.js";

// What the jobs service needs to know about the registered types.
export type JobCatalog = {
  workers: number;
  userTypes(): string[];
  runHook(name: JobHookName, job: JobRecord, repos: Repositories): void;
};
