import { chunkerVersion } from "@hako/extractors";
import { describe, expect, it } from "vitest";
import { createItemService } from "../items/item-service.js";
import { createTestRuntime, testJobContext, user } from "../testing/index.js";
import { enqueueStaleIndexes } from "./enqueue-stale-indexes.js";
import { createIndexItemHandler } from "./index-item-handler.js";

const { ctx } = testJobContext();

function setUp() {
  const runtime = createTestRuntime();
  const items = createItemService(runtime);
  const handler = createIndexItemHandler(runtime);
  return { ...runtime, items, handler };
}

describe("index_item handler", () => {
  it("chunks the stored content and records the chunker version", async () => {
    const { items, handler, store, now } = setUp();
    const { item } = items.create(user, { url: "https://a.example" });
    store.itemContent.upsert({
      itemId: item.id,
      contentMd: "# Setup\n\nInstall it.",
      wordCount: 3,
      extractedAt: now(),
    });

    await handler.run({ itemId: item.id }, ctx);

    expect(store.chunks.listForItem(item.id)).toMatchObject([
      { text: "Install it.", headingPath: "Setup" },
    ]);
    expect(store.itemContent.find(item.id)?.indexVersion).toBe(chunkerVersion);
  });

  it("removes the chunks of an item without content", async () => {
    const { items, handler, store } = setUp();
    const { item } = items.create(user, { url: "https://a.example" });
    store.chunks.replaceForItem(item.id, [{ text: "stale" }]);

    await handler.run({ itemId: item.id }, ctx);

    expect(store.chunks.listForItem(item.id)).toEqual([]);
  });
});

describe("enqueueStaleIndexes", () => {
  it("enqueues items saved before search and items chunked by an older version", () => {
    const { items, store, enqueue, enqueued, now } = setUp();
    const content = (itemId: string, indexVersion?: number) => ({
      itemId,
      contentMd: "Body",
      wordCount: 1,
      extractedAt: now(),
      ...(indexVersion !== undefined && { indexVersion }),
    });
    const legacy = items.create(user, { url: "https://a.example" }).item;
    const older = items.create(user, { url: "https://b.example" }).item;
    const current = items.create(user, { url: "https://c.example" }).item;
    store.itemContent.upsert(content(legacy.id));
    store.itemContent.upsert(content(older.id, chunkerVersion - 1));
    store.itemContent.upsert(content(current.id, chunkerVersion));
    enqueued.length = 0;

    expect(enqueueStaleIndexes({ store, enqueue })).toBe(2);
    expect(enqueued.map((j) => j.dedupeKey).sort()).toEqual(
      [`index_item:${legacy.id}`, `index_item:${older.id}`].sort(),
    );
  });
});

describe("transcripts", () => {
  const transcript = (itemId: string, indexVersion?: number) => ({
    itemId,
    language: "en",
    auto: true,
    segments: [{ start: 42, text: "Spoken words about kafka." }],
    chapters: [],
    updatedAt: new Date("2026-01-01T00:00:00.000Z"),
    ...(indexVersion !== undefined && { indexVersion }),
  });

  it("indexes a video that only has a transcript, with start times", async () => {
    const { items, handler, store } = setUp();
    const { item } = items.create(user, { url: "https://a.example" });
    store.itemTranscripts.replace(transcript(item.id));

    await handler.run({ itemId: item.id }, ctx);

    expect(store.chunks.listForItem(item.id)).toMatchObject([{ startSeconds: 42 }]);
    expect(store.itemTranscripts.find(item.id)?.indexVersion).toBe(chunkerVersion);
  });

  it("enqueues transcripts that were not chunked with the current version", () => {
    const { items, store, enqueue, enqueued } = setUp();
    const old = items.create(user, { url: "https://a.example" }).item;
    const current = items.create(user, { url: "https://b.example" }).item;
    store.itemTranscripts.replace(transcript(old.id));
    store.itemTranscripts.replace(transcript(current.id, chunkerVersion));
    enqueued.length = 0;

    expect(enqueueStaleIndexes({ store, enqueue })).toBe(1);
    expect(enqueued.map((j) => j.dedupeKey)).toEqual([`index_item:${old.id}`]);
  });
});
