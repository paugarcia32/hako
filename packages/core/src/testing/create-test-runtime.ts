import { createStore } from "@hako/db";
import { createTestDb } from "@hako/db/testing";

export function createTestRuntime() {
  const { db } = createTestDb();
  let time = Date.parse("2026-01-01T00:00:00.000Z");
  let seq = 0;
  return {
    db,
    store: createStore(db),
    now: () => new Date(time),
    newId: () => `id-${String(++seq).padStart(4, "0")}`,
    advance(ms = 1000) {
      time += ms;
    },
  };
}
