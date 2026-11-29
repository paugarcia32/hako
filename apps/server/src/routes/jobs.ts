import {
  JobListQuery,
  type JobsSummary,
  RetryFailedRequest,
  type RetryFailedResponse,
} from "@hako/schemas";
import { Hono } from "hono";
import { currentActor } from "../http/current-actor.js";
import { currentServices } from "../http/current-services.js";
import { parseJson } from "../http/parse-json.js";
import { parseQuery } from "../http/parse-query.js";
import { requireLevel } from "../http/require-level.js";
import type { AppEnv } from "../models/app-env.js";
import { toJob, toJobList } from "../presenters/job.js";

export const jobs = new Hono<AppEnv>()
  .get("/summary", requireLevel("read"), (c) => {
    const { batches, ...summary } = currentServices(c).jobs.summary();
    const body: JobsSummary = {
      ...summary,
      batches: batches.map((batch) => ({ ...batch, kind: "import" })),
    };
    return c.json(body);
  })
  .get("/", requireLevel("read"), (c) => {
    const { status, type, itemId, batchId, cursor, limit } = parseQuery(c, JobListQuery);
    const page = currentServices(c).jobs.list({
      status,
      ...(type && { type }),
      ...(itemId && { itemId }),
      ...(batchId && { batchId }),
      ...(cursor && { cursor }),
      ...(limit && { limit }),
    });
    return c.json(toJobList(page));
  })
  .get("/:id", requireLevel("read"), (c) => {
    return c.json(toJob(currentServices(c).jobs.get(c.req.param("id"))));
  })
  .post("/retry-failed", requireLevel("reorganize"), async (c) => {
    const { type, batchId } = await parseJson(c, RetryFailedRequest);
    const body: RetryFailedResponse = currentServices(c).jobs.retryFailed(currentActor(c), {
      ...(type && { type }),
      ...(batchId && { batchId }),
    });
    c.var.log.info({ retried: body.retried, type, batchId }, "failed jobs retried");
    return c.json(body);
  })
  .post("/:id/retry", requireLevel("reorganize"), (c) => {
    const job = currentServices(c).jobs.retry(currentActor(c), c.req.param("id"));
    c.var.log.info({ jobId: job.id, jobType: job.type }, "job retried");
    return c.json(toJob(job));
  })
  .post("/:id/cancel", requireLevel("reorganize"), (c) => {
    const job = currentServices(c).jobs.cancel(currentActor(c), c.req.param("id"));
    c.var.log.info({ jobId: job.id, jobType: job.type }, "job cancelled");
    return c.json(toJob(job));
  })
  .post("/:id/dismiss", requireLevel("reorganize"), (c) => {
    const job = currentServices(c).jobs.dismiss(currentActor(c), c.req.param("id"));
    c.var.log.info({ jobId: job.id, jobType: job.type }, "job dismissed");
    return c.json(toJob(job));
  });
