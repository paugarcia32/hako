import { describe, expect, it } from "vitest";
import { recordActivity } from "../activity/record-activity.js";
import { createTestRuntime, user } from "../testing/index.js";
import { withOperation } from "./with-operation.js";

function countRows(runtime: ReturnType<typeof createTestRuntime>, table: string) {
  const row = runtime.db.$client.prepare(`SELECT count(*) AS n FROM ${table}`).get();
  return (row as { n: number }).n;
}

describe("withOperation", () => {
  it("commits the operation, its changes and its activity together", () => {
    const runtime = createTestRuntime();

    withOperation(runtime, user, "Changed the theme", (op) => {
      op.repos.settings.set("theme", "dark", runtime.now());
      recordActivity(op, {
        action: "settings.updated",
        targetKind: "settings",
        targetId: "theme",
        data: {},
      });
    });

    expect(runtime.store.settings.get("theme")).toBe("dark");
    expect(countRows(runtime, "operations")).toBe(1);
    expect(countRows(runtime, "activity_log")).toBe(1);
  });

  it("leaves nothing behind when the work throws halfway", () => {
    const runtime = createTestRuntime();

    expect(() =>
      withOperation(runtime, user, "Changed the theme", (op) => {
        op.repos.settings.set("theme", "dark", runtime.now());
        recordActivity(op, {
          action: "settings.updated",
          targetKind: "settings",
          targetId: "theme",
          data: {},
        });
        throw new Error("boom");
      }),
    ).toThrow("boom");

    expect(runtime.store.settings.get("theme")).toBeUndefined();
    expect(countRows(runtime, "operations")).toBe(0);
    expect(countRows(runtime, "activity_log")).toBe(0);
  });
});
