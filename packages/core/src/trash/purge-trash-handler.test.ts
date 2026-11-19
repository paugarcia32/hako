import type { JobContext } from "@hako/jobs";
import { pino } from "pino";
import { describe, expect, it } from "vitest";
import { enqueuePendingFetches } from "../ingestion/enqueue-pending-fetches.js";
import { createItemService } from "../items/item-service.js";
import { enqueueStaleIndexes } from "../search/enqueue-stale-indexes.js";
import { createIndexItemHandler } from "../search/index-item-handler.js";
import { createTestRuntime, user } from "../testing/index.js";
import { createPurgeTrashHandler } from "./purge-trash-handler.js";
import { purgeTrashJob, purgeTrashJobType } from "./purge-trash-job.js";
import { createTrashService } from "./trash-service.js";

const ctx: JobContext = { jobId: "job-1", attempt: 1, log: pino({ level: "silent" }) };
const day = 24 * 60 * 60 * 1000;

function setUp() {
  const runtime = createTestRuntime();
  const trash = createTrashService(runtime);
  return {
    ...runtime,
    trash,
    items: createItemService(runtime),
    handler: createPurgeTrashHandler({ trash, now: runtime.now }),
  };
}

describe("purge_trash job", () => {
  it("purges expired trash and schedules itself for the next day with the same dedupe key", async () => {
    const { items, trash, handler, store, advance, now } = setUp();
    const { item } = items.create(user, { url: "https://a.example" });
    trash.trash(user, [item.id]);
    advance(31 * day);

    await handler.run({}, ctx);

    expect(store.trash.findItem(item.id)).toBeUndefined();
    expect(handler.next?.({}, ctx)).toEqual({
      type: purgeTrashJobType,
      payload: {},
      dedupeKey: purgeTrashJobType,
      runAt: new Date(now().getTime() + day),
    });
  });

  it("is queued at startup with a dedupe key, so only one exists", () => {
    expect(purgeTrashJob()).toEqual({
      type: purgeTrashJobType,
      payload: {},
      dedupeKey: purgeTrashJobType,
    });
  });
});

describe("ingestion and trashed items", () => {
  it("does not index an item in the trash", async () => {
    const runtime = setUp();
    const { items, trash, store, now } = runtime;
    const { item } = items.create(user, { url: "https://a.example" });
    store.itemContent.upsert({
      itemId: item.id,
      contentMd: "Hello",
      wordCount: 1,
      extractedAt: now(),
    });
    trash.trash(user, [item.id]);

    await createIndexItemHandler(runtime).run({ itemId: item.id }, ctx);

    expect(store.chunks.listForItem(item.id)).toEqual([]);
  });

  it("enqueues no startup fetch or reindex for items in the trash", () => {
    const { items, trash, store, now } = setUp();
    const { item } = items.create(user, { url: "https://a.example" });
    store.itemContent.upsert({
      itemId: item.id,
      contentMd: "Hello",
      wordCount: 1,
      extractedAt: now(),
    });
    trash.trash(user, [item.id]);
    const enqueued: string[] = [];
    const enqueue = (request: { type: string }) => {
      enqueued.push(request.type);
      return true;
    };

    enqueuePendingFetches({ store, enqueue });
    enqueueStaleIndexes({ store, enqueue });

    expect(enqueued).toEqual([]);
  });
});
