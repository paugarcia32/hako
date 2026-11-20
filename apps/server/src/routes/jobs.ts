import {
  JobListQuery,
  type JobsSummary,
  RetryFailedRequest,
  type RetryFailedResponse,
} from "@hako/schemas";
import { Hono } from "hono";
import { currentActor } from "../http/current-actor.js";
import { parseJson } from "../http/parse-json.js";
import { parseQuery } from "../http/parse-query.js";
import { requireLevel } from "../http/require-level.js";
import type { AppEnv } from "../models/app-env.js";
import { toJob, toJobList } from "../presenters/job.js";

export const jobs = new Hono<AppEnv>()
  .get("/summary", requireLevel("read"), (c) => {
    const body: JobsSummary = c.var.container.services.jobs.summary();
    return c.json(body);
  })
  .get("/", requireLevel("read"), (c) => {
    const { status, type, itemId, cursor, limit } = parseQuery(c, JobListQuery);
    const page = c.var.container.services.jobs.list({
      status,
      ...(type && { type }),
      ...(itemId && { itemId }),
      ...(cursor && { cursor }),
      ...(limit && { limit }),
    });
    return c.json(toJobList(page));
  })
  .get("/:id", requireLevel("read"), (c) => {
    return c.json(toJob(c.var.container.services.jobs.get(c.req.param("id"))));
  })
  .post("/retry-failed", requireLevel("reorganize"), async (c) => {
    const { type } = await parseJson(c, RetryFailedRequest);
    const body: RetryFailedResponse = c.var.container.services.jobs.retryFailed(
      currentActor(c),
      type,
    );
    c.var.log.info({ retried: body.retried, type }, "failed jobs retried");
    return c.json(body);
  })
  .post("/:id/retry", requireLevel("reorganize"), (c) => {
    const job = c.var.container.services.jobs.retry(currentActor(c), c.req.param("id"));
    c.var.log.info({ jobId: job.id, jobType: job.type }, "job retried");
    return c.json(toJob(job));
  })
  .post("/:id/cancel", requireLevel("reorganize"), (c) => {
    const job = c.var.container.services.jobs.cancel(currentActor(c), c.req.param("id"));
    c.var.log.info({ jobId: job.id, jobType: job.type }, "job cancelled");
    return c.json(toJob(job));
  })
  .post("/:id/dismiss", requireLevel("reorganize"), (c) => {
    const job = c.var.container.services.jobs.dismiss(currentActor(c), c.req.param("id"));
    c.var.log.info({ jobId: job.id, jobType: job.type }, "job dismissed");
    return c.json(toJob(job));
  });
