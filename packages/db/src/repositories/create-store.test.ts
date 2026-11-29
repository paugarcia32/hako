import { describe, expect, it } from "vitest";
import { closeDb, openDb } from "../open-db.js";
import { createTestStore } from "../testing/create-test-store.js";
import { createTestDb } from "../testing/index.js";

const at = new Date("2026-01-01T00:00:00.000Z");

describe("store.transaction", () => {
  it("holds the write lock from the start, so another connection cannot write in between", () => {
    const { db, path } = createTestDb();
    const other = openDb(path);
    other.$client.pragma("busy_timeout = 0");
    const store = createTestStore(db);

    store.transaction((repos) => {
      repos.settings.get("theme");
      expect(() =>
        other.$client
          .prepare(
            "INSERT INTO user_settings (user_id, key, value, updated_at) VALUES ('user-owner@example.com', 'x', '1', 0)",
          )
          .run(),
      ).toThrow(/SQLITE_BUSY|locked/);
      repos.settings.set("theme", "dark", at);
    });
    closeDb(other);

    expect(store.settings.get("theme")).toBe("dark");
  });

  it("rolls back every write when the work throws", () => {
    const { db } = createTestDb();
    const store = createTestStore(db);

    expect(() =>
      store.transaction((repos) => {
        repos.settings.set("theme", "dark", at);
        throw new Error("boom");
      }),
    ).toThrow("boom");

    expect(store.settings.get("theme")).toBeUndefined();
  });
});
