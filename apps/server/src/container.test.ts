import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Actor } from "@hako/core/auth";
import type { Db } from "@hako/db";
import type { FetchPage } from "@hako/extractors";
import { describe, expect, it, onTestFinished } from "vitest";
import { createApp } from "./app.js";
import { createContainer } from "./container.js";
import { createLogger } from "./logger.js";
import type { Config } from "./models/config.js";
import { signUpOwner, testBaseUrl } from "./testing/index.js";

const owner: Actor = { kind: "user" };

const fakeFetch: FetchPage = async (url) => ({
  url,
  html: "<html><head><title>Recovered</title></head><body><p>Hi</p></body></html>",
});

const noNetwork: FetchPage = async (url) => {
  throw new Error(`Tests do not use the network (tried to fetch ${url})`);
};

function bootFrom(dataDir: string, fetchPage?: FetchPage) {
  const config: Config = {
    dataDir,
    dbPath: join(dataDir, "hako.db"),
    port: 0,
    logLevel: "silent",
    env: "test",
    baseUrl: testBaseUrl,
    jobConcurrency: 1,
    fetchAllowPrivate: false,
    maxFileBytes: 50 * 1024 * 1024,
    ocrLangs: ["eng"],
    ocrMaxPages: 5,
  };
  const container = createContainer({
    config,
    log: createLogger(config),
    ...(fetchPage && { fetchPage }),
  });
  return { container, app: createApp(container) };
}

describe("container restart", () => {
  it("keeps the user and the session, using the secret generated in /data", async () => {
    const dataDir = mkdtempSync(join(tmpdir(), "hako-restart-"));
    onTestFinished(() => rmSync(dataDir, { recursive: true, force: true }));

    const first = bootFrom(dataDir);
    const { cookie } = await signUpOwner(first.app);
    await first.container.close();

    const second = bootFrom(dataDir);
    onTestFinished(() => second.container.close());

    const status = await second.app.request("/api/setup/status");
    expect(await status.json()).toEqual({ needsSetup: false });
    const authed = await second.app.request("/api/api-keys", { headers: { Cookie: cookie } });
    expect(authed.status).toBe(200);
  });

  it("finishes a fetch that was running when the server stopped", async () => {
    const dataDir = mkdtempSync(join(tmpdir(), "hako-restart-"));
    onTestFinished(() => rmSync(dataDir, { recursive: true, force: true }));

    const first = bootFrom(dataDir);
    const { item } = first.container.services.items.create(owner, { url: "https://a.example/" });
    first.container.db.$client.exec("UPDATE jobs SET status = 'running', attempts = 1");
    await first.container.close();

    const second = bootFrom(dataDir, fakeFetch);
    onTestFinished(() => second.container.close());
    second.container.start();
    await second.container.jobs.runDue();

    expect(second.container.services.items.get(item.id)).toMatchObject({
      title: "Recovered",
      fetchStatus: "ok",
    });
  });

  it("indexes content saved before search existed", async () => {
    const dataDir = mkdtempSync(join(tmpdir(), "hako-restart-"));
    onTestFinished(() => rmSync(dataDir, { recursive: true, force: true }));

    const first = bootFrom(dataDir);
    const { item } = first.container.services.items.create(owner, { url: "https://a.example/" });
    first.container.db.$client
      .prepare(
        "INSERT INTO item_content (item_id, content_md, word_count, extracted_at) VALUES (?, ?, 3, 0)",
      )
      .run(item.id, "Durable write ahead logging");
    first.container.db.$client.exec("DELETE FROM jobs; UPDATE items SET fetch_status = 'ok'");
    await first.container.close();

    const second = bootFrom(dataDir, noNetwork);
    onTestFinished(() => second.container.close());
    second.container.start();
    await second.container.jobs.runDue();

    const found = second.container.services.items.list({ q: "durable" });
    expect(found.items.map((i) => i.id)).toEqual([item.id]);
  });

  it("keeps one purge_trash job queued across restarts", async () => {
    const dataDir = mkdtempSync(join(tmpdir(), "hako-restart-"));
    onTestFinished(() => rmSync(dataDir, { recursive: true, force: true }));
    const purgeJobStatuses = (db: Db) =>
      db.$client
        .prepare("SELECT status FROM jobs WHERE type = 'purge_trash' ORDER BY created_at")
        .all();

    const first = bootFrom(dataDir);
    first.container.start();
    await first.container.jobs.runDue();
    expect(purgeJobStatuses(first.container.db)).toEqual([
      { status: "done" },
      { status: "queued" },
    ]);
    await first.container.close();

    const second = bootFrom(dataDir, noNetwork);
    onTestFinished(() => second.container.close());
    second.container.start();

    expect(purgeJobStatuses(second.container.db)).toEqual([
      { status: "done" },
      { status: "queued" },
    ]);
  });
});
