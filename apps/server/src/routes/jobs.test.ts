import { ExternalError } from "@hako/core/errors";
import { indexItemJob } from "@hako/core/search";
import type { FetchPage } from "@hako/extractors";
import {
  ItemDetail,
  ItemListResponse,
  ItemSummary,
  Job,
  JobListResponse,
  JobsSummary,
  RetryFailedResponse,
} from "@hako/schemas";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { apiClient, createTestApiKey, createTestContainer, signUpOwner } from "../testing/index.js";

const blockedUrl = "https://medium.com/@me/post";

const fetchPage: FetchPage = async (url) => {
  if (url === blockedUrl) {
    throw new ExternalError(
      "fetch_http_4xx",
      "The site refused the page",
      { url, httpStatus: 403, host: "medium.com" },
      { retryable: false, publicFields: ["httpStatus", "host"] },
    );
  }
  return { url, html: "<title>Fine</title><p>ok</p>" };
};

async function setUp() {
  const { app, container } = createTestContainer({ fetchPage });
  const { cookie } = await signUpOwner(app);
  const api = apiClient(app, cookie);
  const save = async (url: string) =>
    ItemSummary.parse(await (await api.post("/api/items", { url })).json());
  const list = async (query: string) => {
    const res = await api.get(`/api/jobs${query}`);
    expect(res.status).toBe(200);
    return JobListResponse.parse(await res.json()).jobs;
  };
  const keyApi = async (level: "read" | "add" | "reorganize") =>
    apiClient(app, (await createTestApiKey(app, cookie, level)).key);
  return { app, container, cookie, api, save, list, keyApi };
}

describe("GET /api/jobs", () => {
  it("lists user jobs with their target and never internal ones", async () => {
    const { api, container, save, list } = await setUp();
    // Sign-up schedules the library's own jobs; they reschedule themselves for later.
    await container.jobs.runDue();
    const item = await save("https://example.com/a");
    const { id: userId } = z
      .object({ id: z.string() })
      .parse(container.db.$client.prepare("SELECT id FROM user").get());
    container.jobs.enqueueFor(userId)(indexItemJob(item.id));

    const active = await list("?status=active");
    await container.jobs.runDue();
    const done = await list("?status=done");

    expect(active).toMatchObject([
      {
        type: "fetch_item",
        status: "queued",
        queuePosition: 1,
        target: { kind: "item", id: item.id, url: "https://example.com/a" },
      },
    ]);
    expect(done.map((j) => j.type)).toEqual(["fetch_item"]);
    const { id: internalId } = z
      .object({ id: z.string() })
      .parse(container.db.$client.prepare("SELECT id FROM jobs WHERE type = 'index_item'").get());
    expect((await api.get(`/api/jobs/${internalId}`)).status).toBe(404);
  });

  it("filters failed jobs by type and item, with readable error details", async () => {
    const { container, save, list } = await setUp();
    const blocked = await save(blockedUrl);
    await save("https://example.com/ok");
    await container.jobs.runDue();

    const failed = await list("?status=failed");

    expect(failed).toMatchObject([
      {
        status: "failed",
        target: { id: blocked.id },
        error: { code: "fetch_http_4xx", details: { httpStatus: 403, host: "medium.com" } },
      },
    ]);
    expect(await list(`?status=failed&itemId=${blocked.id}`)).toHaveLength(1);
    expect(await list("?status=failed&type=import")).toEqual([]);
    expect(await list("?status=done")).toHaveLength(1);
  });

  it("answers 400 for an unknown status", async () => {
    const { api } = await setUp();

    expect((await api.get("/api/jobs?status=everything")).status).toBe(400);
  });
});

describe("GET /api/jobs/summary", () => {
  it("counts active and failed user jobs and reports the workers", async () => {
    const { api, container, save } = await setUp();
    await save(blockedUrl);
    await container.jobs.runDue();
    await save("https://example.com/a");

    const summary = JobsSummary.parse(await (await api.get("/api/jobs/summary")).json());

    expect(summary).toEqual({
      running: 0,
      queued: 1,
      retrying: 0,
      failed: 1,
      byType: { fetch_item: { active: 1, failed: 1 } },
      workers: 1,
      batches: [],
    });
  });
});

describe("job actions", () => {
  it("retries a failed job, then retries all failed ones", async () => {
    const { api, container, save, list } = await setUp();
    await save(blockedUrl);
    await container.jobs.runDue();
    const [failed] = await list("?status=failed");

    const res = await api.post(`/api/jobs/${failed?.id}/retry`, {});
    expect(res.status).toBe(200);
    expect(Job.parse(await res.json())).toMatchObject({ status: "queued", attempts: 0 });

    await container.jobs.runDue();
    const all = await api.post("/api/jobs/retry-failed", {});
    expect(RetryFailedResponse.parse(await all.json())).toEqual({ retried: 1 });
  });

  it("dismisses a failed fetch, which keeps the item as a link", async () => {
    const { api, container, save, list } = await setUp();
    const item = await save(blockedUrl);
    await container.jobs.runDue();
    const [failed] = await list("?status=failed");

    expect((await api.post(`/api/jobs/${failed?.id}/dismiss`, {})).status).toBe(200);

    expect(await list("?status=failed")).toEqual([]);
    const detail = ItemDetail.parse(await (await api.get(`/api/items/${item.id}`)).json());
    expect(detail.fetchStatus).toBe("skipped");
  });

  it("cancels a queued job and refuses a running one with job_running", async () => {
    const { api, container, save, list } = await setUp();
    await save("https://example.com/a");
    await save("https://example.com/b");
    const [first, second] = await list("?status=active");
    container.db.$client
      .prepare("UPDATE jobs SET status = 'running', attempts = 1 WHERE id = ?")
      .run(first?.id);

    const running = await api.post(`/api/jobs/${first?.id}/cancel`, {});
    const queued = await api.post(`/api/jobs/${second?.id}/cancel`, {});

    expect(running.status).toBe(409);
    expect(await running.json()).toMatchObject({ error: { code: "job_running" } });
    expect(queued.status).toBe(200);
    expect(Job.parse(await queued.json()).status).toBe("cancelled");
  });

  it("needs the reorganize level to act and the read level to look", async () => {
    const { save, container, keyApi, list } = await setUp();
    await save(blockedUrl);
    await container.jobs.runDue();
    const [failed] = await list("?status=failed");
    const read = await keyApi("read");
    const add = await keyApi("add");
    const reorganize = await keyApi("reorganize");

    expect((await read.get("/api/jobs")).status).toBe(200);
    expect((await read.get("/api/jobs/summary")).status).toBe(200);
    expect((await read.get(`/api/jobs/${failed?.id}`)).status).toBe(200);
    for (const path of [
      `/api/jobs/${failed?.id}/retry`,
      `/api/jobs/${failed?.id}/cancel`,
      `/api/jobs/${failed?.id}/dismiss`,
      "/api/jobs/retry-failed",
    ]) {
      expect((await add.post(path, {})).status).toBe(403);
    }
    expect((await reorganize.post(`/api/jobs/${failed?.id}/dismiss`, {})).status).toBe(200);
  });
});

describe("GET /api/items/:id fetch details", () => {
  it("carries the latest fetch job's attempts, last try and error", async () => {
    const { api, container, save } = await setUp();
    const item = await save(blockedUrl);
    await container.jobs.runDue();

    const detail = ItemDetail.parse(await (await api.get(`/api/items/${item.id}`)).json());

    expect(detail.fetchStatus).toBe("failed");
    expect(detail.fetch).toMatchObject({
      attempts: 1,
      maxAttempts: 3,
      error: { code: "fetch_http_4xx", details: { httpStatus: 403 } },
    });
    expect(detail.fetch?.lastAttemptAt).toBeDefined();
  });

  it("has only the item's fetch status once the job was cleaned up", async () => {
    const { api, container, save } = await setUp();
    const item = await save(blockedUrl);
    await container.jobs.runDue();
    container.db.$client.exec("DELETE FROM jobs");

    const detail = ItemDetail.parse(await (await api.get(`/api/items/${item.id}`)).json());

    expect(detail).toMatchObject({ fetchStatus: "failed", fetchError: "fetch_http_4xx" });
    expect(detail.fetch).toBeUndefined();
  });
});

describe("fetch progress and failure on item summaries", () => {
  async function listed(api: ReturnType<typeof apiClient>, id: string) {
    const { items } = ItemListResponse.parse(await (await api.get("/api/items")).json());
    return items.find((i) => i.id === id);
  }

  it("is queued before any attempt", async () => {
    const { api, save } = await setUp();
    const item = await save("https://example.com/a");

    expect((await listed(api, item.id))?.fetchProgress).toEqual({
      state: "queued",
      attempt: 1,
      maxAttempts: 3,
    });
  });

  it("is running during the first attempt", async () => {
    const { api, container, save } = await setUp();
    const item = await save("https://example.com/a");
    container.db.$client.exec("UPDATE jobs SET status = 'running', attempts = 1");

    expect((await listed(api, item.id))?.fetchProgress).toEqual({
      state: "running",
      attempt: 1,
      maxAttempts: 3,
    });
  });

  it("is retrying with the next attempt while waiting after a failure", async () => {
    const { api, container, save } = await setUp();
    const item = await save("https://example.com/a");
    container.db.$client.exec(
      "UPDATE jobs SET attempts = 1, error_code = 'fetch_timeout', run_at = run_at + 60000",
    );

    expect((await listed(api, item.id))?.fetchProgress).toEqual({
      state: "retrying",
      attempt: 2,
      maxAttempts: 3,
    });
    const detail = ItemDetail.parse(await (await api.get(`/api/items/${item.id}`)).json());
    expect(detail.fetchProgress).toMatchObject({ state: "retrying", attempt: 2 });
  });

  it("is retrying on a later running attempt", async () => {
    const { api, container, save } = await setUp();
    const item = await save("https://example.com/a");
    container.db.$client.exec("UPDATE jobs SET status = 'running', attempts = 2");

    expect((await listed(api, item.id))?.fetchProgress).toEqual({
      state: "retrying",
      attempt: 2,
      maxAttempts: 3,
    });
  });

  it("shows the failure reason of a failed fetch and no progress", async () => {
    const { api, container, save } = await setUp();
    const item = await save(blockedUrl);
    await container.jobs.runDue();

    const found = await listed(api, item.id);

    expect(found?.fetchFailure).toMatchObject({
      code: "fetch_http_4xx",
      details: { httpStatus: 403, host: "medium.com" },
    });
    expect(found?.fetchProgress).toBeUndefined();
  });

  it("has neither field for a fetched item", async () => {
    const { api, container, save } = await setUp();
    const item = await save("https://example.com/a");
    await container.jobs.runDue();

    const found = await listed(api, item.id);

    expect(found?.fetchStatus).toBe("ok");
    expect(found?.fetchProgress).toBeUndefined();
    expect(found?.fetchFailure).toBeUndefined();
  });

  it("has no failure once the job was cleaned up", async () => {
    const { api, container, save } = await setUp();
    const item = await save(blockedUrl);
    await container.jobs.runDue();
    container.db.$client.exec("DELETE FROM jobs");

    expect((await listed(api, item.id))?.fetchFailure).toBeUndefined();
  });
});
