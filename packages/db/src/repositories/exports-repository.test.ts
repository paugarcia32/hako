import { describe, expect, it } from "vitest";
import { createTestDb } from "../testing/create-test-db.js";
import { createTestStore } from "../testing/create-test-store.js";

const at = new Date("2026-11-21T10:00:00.000Z");
const later = (ms: number) => new Date(at.getTime() + ms);

function setUp() {
  const store = createTestStore(createTestDb().db);
  for (const id of ["exp-1", "exp-2"]) {
    store.exports.insert({
      id,
      format: "html",
      scope: { kind: "project", projectId: "p1" },
      filename: `${id}.html`,
      createdBy: "user",
      createdAt: id === "exp-1" ? at : later(1),
    });
  }
  return store;
}

describe("exportsRepository", () => {
  it("starts queued and changes only from the allowed statuses", () => {
    const store = setUp();

    expect(store.exports.findById("exp-1")).toMatchObject({
      status: "queued",
      scope: { kind: "project", projectId: "p1" },
    });
    expect(store.exports.transition("exp-1", ["running"], { status: "done" }, at)).toBe(false);
    expect(
      store.exports.transition("exp-1", ["queued"], { status: "running", startedAt: at }, at),
    ).toBe(true);
    expect(store.exports.findById("exp-1")).toMatchObject({ status: "running", startedAt: at });
  });

  it("lists the newest first without the expired ones, and finds the expired files", () => {
    const store = setUp();
    store.exports.transition("exp-1", ["queued"], { status: "done", expiresAt: later(10) }, at);
    store.exports.transition("exp-2", ["queued"], { status: "expired" }, at);

    expect(store.exports.listRecent(10).map((e) => e.id)).toEqual(["exp-1"]);
    expect(store.exports.listExpiredIds(later(10))).toEqual([]);
    expect(store.exports.listExpiredIds(later(11))).toEqual(["exp-1"]);
  });

  it("titles a job whose target is an export with the file name", () => {
    const store = setUp();
    store.jobs.insert({
      id: "job-1",
      type: "run_export",
      payload: { exportId: "exp-1" },
      target: { kind: "export", id: "exp-1" },
      maxAttempts: 3,
      runAt: at,
      createdAt: at,
    });

    expect(store.jobs.findView("job-1", at)?.targetTitle).toBe("exp-1.html");
  });
});
