import type { JobsRepository } from "@hako/db";
import type { JobRequest } from "./job-request.js";

// Pass the transaction's `jobs` repository to save the job atomically with other changes.
export type EnqueueJob = (request: JobRequest, jobs?: JobsRepository) => boolean;
