import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Actor } from "@hako/core/auth";
import type { Db } from "@hako/db";
import { insertTestUser } from "@hako/db/testing";
import type { FetchPage } from "@hako/extractors";
import { describe, expect, it, onTestFinished } from "vitest";
import { createApp } from "./app.js";
import { createContainer } from "./container.js";
import { createLogger } from "./logger.js";
import type { Config } from "./models/config.js";
import type { Container } from "./models/container.js";
import { signUpOwner, testBaseUrl } from "./testing/index.js";

const owner: Actor = { kind: "user" };

const fakeFetch: FetchPage = async (url) => ({
  url,
  html: "<html><head><title>Recovered</title></head><body><p>Hi</p></body></html>",
});

const noNetwork: FetchPage = async (url) => {
  throw new Error(`Tests do not use the network (tried to fetch ${url})`);
};

// The test user's library, its user created when missing.
function libraryOf(container: Container) {
  return container.servicesFor(insertTestUser(container.db));
}

function bootFrom(dataDir: string, fetchPage?: FetchPage) {
  const config: Config = {
    dataDir,
    dbPath: join(dataDir, "hako.db"),
    dbCacheMb: 64,
    port: 0,
    logLevel: "silent",
    env: "test",
    baseUrl: testBaseUrl,
    jobConcurrency: 1,
    fetchAllowPrivate: false,
    maxFileBytes: 50 * 1024 * 1024,
    ocrLangs: ["eng"],
    ocrMaxPages: 5,
    signups: "closed",
    trustedProxies: [],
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
    expect(await status.json()).toEqual({ needsSetup: false, signupOpen: false });
    const authed = await second.app.request("/api/api-keys", { headers: { Cookie: cookie } });
    expect(authed.status).toBe(200);
  });

  it("finishes a fetch that was running when the server stopped", async () => {
    const dataDir = mkdtempSync(join(tmpdir(), "hako-restart-"));
    onTestFinished(() => rmSync(dataDir, { recursive: true, force: true }));

    const first = bootFrom(dataDir);
    const { item } = libraryOf(first.container).items.create(owner, { url: "https://a.example/" });
    first.container.db.$client.exec("UPDATE jobs SET status = 'running', attempts = 1");
    await first.container.close();

    const second = bootFrom(dataDir, fakeFetch);
    onTestFinished(() => second.container.close());
    second.container.start();
    await second.container.jobs.runDue();

    expect(libraryOf(second.container).items.get(item.id)).toMatchObject({
      title: "Recovered",
      fetchStatus: "ok",
    });
  });

  it("indexes content saved before search existed", async () => {
    const dataDir = mkdtempSync(join(tmpdir(), "hako-restart-"));
    onTestFinished(() => rmSync(dataDir, { recursive: true, force: true }));

    const first = bootFrom(dataDir);
    const { item } = libraryOf(first.container).items.create(owner, { url: "https://a.example/" });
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

    const found = libraryOf(second.container).items.list({ q: "durable" });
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
    insertTestUser(first.container.db);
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

describe("container ids", () => {
  it("gives new rows time-ordered UUID v7 ids", () => {
    const dataDir = mkdtempSync(join(tmpdir(), "hako-ids-"));
    onTestFinished(() => rmSync(dataDir, { recursive: true, force: true }));
    const { container } = bootFrom(dataDir);
    onTestFinished(() => container.close());

    const first = libraryOf(container).items.create(owner, { url: "https://a.example/" }).item;
    const second = libraryOf(container).items.create(owner, { url: "https://b.example/" }).item;

    const uuidV7 = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
    expect(first.id).toMatch(uuidV7);
    expect(second.id).toMatch(uuidV7);
    expect(first.id.slice(0, 8) <= second.id.slice(0, 8)).toBe(true);
  });
});
