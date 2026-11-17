import { createStore } from "@hako/db";
import { createTestDb } from "@hako/db/testing";
import type { EnqueueJob, JobRequest } from "@hako/jobs";

export function createTestRuntime() {
  const { db } = createTestDb();
  let time = Date.parse("2026-01-01T00:00:00.000Z");
  let seq = 0;
  const enqueued: JobRequest[] = [];
  const enqueue: EnqueueJob = (request) => {
    enqueued.push(request);
    return true;
  };

  return {
    db,
    store: createStore(db),
    enqueue,
    enqueued,
    now: () => new Date(time),
    newId: () => `id-${String(++seq).padStart(4, "0")}`,
    advance(ms = 1000) {
      time += ms;
    },
  };
}
