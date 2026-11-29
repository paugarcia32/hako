import { createLibraryStores } from "@hako/db";
import { createTestDb, insertTestUser } from "@hako/db/testing";
import type { EnqueueJob, JobRequest } from "@hako/jobs";

export function createTestRuntime() {
  const { db } = createTestDb();
  const userId = insertTestUser(db);
  const stores = createLibraryStores(db);
  let time = Date.parse("2026-01-01T00:00:00.000Z");
  let seq = 0;
  const enqueued: JobRequest[] = [];
  const enqueue: EnqueueJob = (request) => {
    enqueued.push(request);
    return true;
  };

  return {
    db,
    userId,
    stores,
    store: stores.forUser(userId),
    enqueue,
    enqueued,
    now: () => new Date(time),
    newId: () => `id-${String(++seq).padStart(4, "0")}`,
    advance(ms = 1000) {
      time += ms;
    },
  };
}
