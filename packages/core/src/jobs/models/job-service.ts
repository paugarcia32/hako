import type { JobView } from "@hako/db";
import type { Actor } from "../../auth/models/actor.js";
import type { JobListFilter } from "./job-list-filter.js";
import type { JobPage } from "./job-page.js";
import type { JobsOverview } from "./jobs-overview.js";

export type JobService = {
  summary(): JobsOverview;
  list(filter: JobListFilter): JobPage;
  get(id: string): JobView;
  retry(actor: Actor, id: string): JobView;
  retryFailed(actor: Actor, filter?: { type?: string; batchId?: string }): { retried: number };
  cancel(actor: Actor, id: string): JobView;
  dismiss(actor: Actor, id: string): JobView;
};
