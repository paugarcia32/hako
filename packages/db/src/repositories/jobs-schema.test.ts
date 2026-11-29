import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, onTestFinished } from "vitest";
import { closeDb, openDb, runMigrations } from "../open-db.js";
import { createTestStore } from "../testing/create-test-store.js";
import { insertTestUser } from "../testing/insert-test-user.js";
import { migrationsUpTo } from "../testing/migrations-up-to.js";

const at = new Date("2026-01-01T00:00:00.000Z").getTime();

describe("job visibility migration", () => {
  it("backfills targets, error codes and finish times of existing jobs", () => {
    const dir = mkdtempSync(join(tmpdir(), "hako-upgrade-"));
    const db = openDb(join(dir, "hako.db"));
    onTestFinished(() => {
      closeDb(db);
      rmSync(dir, { recursive: true, force: true });
    });
    runMigrations(db, migrationsUpTo("0009_feeds"));
    const insert = db.$client.prepare(
      `INSERT INTO jobs (id, type, payload, status, attempts, max_attempts, run_at, last_error, created_at, updated_at)
       VALUES (?, ?, ?, ?, 3, 3, ?, ?, ?, ?)`,
    );
    insert.run(
      "f",
      "fetch_item",
      '{"itemId":"i1"}',
      "failed",
      at,
      "fetch_http_4xx: Refused",
      at,
      at + 5,
    );
    insert.run("x", "index_item", '{"itemId":"i2"}', "queued", at, null, at, at);
    insert.run("r", "refresh_feed", '{"feedId":"feed-1"}', "done", at, null, at, at + 7);
    insert.run(
      "u",
      "fetch_item",
      '{"itemId":"i3"}',
      "failed",
      at,
      "unexpected_error: boom",
      at,
      at,
    );
    insert.run("p", "purge_trash", "{}", "failed", at, "no code here", at, at);

    insertTestUser(db);
    runMigrations(db);

    const jobs = createTestStore(db).jobs;
    expect(jobs.findById("f")).toMatchObject({
      target: { kind: "item", id: "i1" },
      error: { code: "fetch_http_4xx" },
      finishedAt: new Date(at + 5),
    });
    expect(jobs.findById("x")?.target).toEqual({ kind: "item", id: "i2" });
    expect(jobs.findById("x")?.error).toBeUndefined();
    expect(jobs.findById("r")).toMatchObject({
      target: { kind: "feed", id: "feed-1" },
      finishedAt: new Date(at + 7),
    });
    expect(jobs.findById("u")?.error?.code).toBe("unknown");
    expect(jobs.findById("p")).toMatchObject({
      target: { kind: "none" },
      error: { code: "unknown" },
    });
  });
});
