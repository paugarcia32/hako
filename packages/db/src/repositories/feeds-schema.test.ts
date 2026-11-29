import { describe, expect, it } from "vitest";
import type { FeedEntryRow } from "../models/feed-entry-row.js";
import type { Store } from "../models/store.js";
import { createTestStore } from "../testing/create-test-store.js";
import { createTestDb } from "../testing/index.js";

const at = new Date("2026-11-01T00:00:00.000Z");
const day = 24 * 60 * 60 * 1000;
const daysLater = (n: number) => new Date(at.getTime() + n * day);

function setup() {
  const store = createTestStore(createTestDb().db);
  store.feeds.insert({
    id: "f1",
    url: "https://blog.example.com/feed.xml",
    kind: "rss",
    title: "Blog",
    destination: "feeds",
    nextFetchAt: at,
    consecutiveFailures: 0,
    createdBy: "user",
    createdAt: at,
    updatedAt: at,
    lastSuccessAt: at,
  });
  return store;
}

function entry(id: string, overrides: Partial<FeedEntryRow> = {}): FeedEntryRow {
  return {
    id,
    feedId: "f1",
    guid: id,
    url: `https://blog.example.com/${id}`,
    title: id,
    publishedAt: at,
    fetchedAt: at,
    outcome: "none",
    lastSeenAt: at,
    ...overrides,
  };
}

function insertItem(store: Store, id: string, sourceFeedId?: string) {
  store.items.insert({
    id,
    url: `https://blog.example.com/${id}`,
    urlNormalized: `https://blog.example.com/${id}`,
    title: id,
    titleSource: "default",
    type: "link",
    status: "inbox",
    createdBy: "user",
    fetchStatus: "ok",
    createdAt: at,
    updatedAt: at,
    ...(sourceFeedId && { sourceFeedId }),
  });
}

describe("feeds schema", () => {
  it("refuses two entries with the same guid in one feed", () => {
    const store = setup();
    store.feedEntries.insert([entry("a")]);

    expect(() => store.feedEntries.insert([entry("b", { guid: "a" })])).toThrow(/UNIQUE/);
  });

  it("deletes entries with their feed and keeps saved items without their source", () => {
    const store = setup();
    insertItem(store, "i1", "f1");
    store.feedEntries.insert([entry("a", { itemId: "i1", outcome: "saved", outcomeAt: at })]);
    expect(store.items.findById("i1")?.sourceFeed).toEqual({ id: "f1", title: "Blog" });

    store.feeds.delete("f1");

    expect(store.feedEntries.findById("a")).toBeUndefined();
    expect(store.items.findById("i1")?.sourceFeed).toBeUndefined();
  });

  it("falls back to no destination project when the project row is deleted", () => {
    const store = setup();
    store.projects.insert({
      id: "p1",
      name: "Reading",
      color: "teal",
      icon: "dot",
      position: 0,
      createdAt: at,
      updatedAt: at,
    });
    store.feeds.update("f1", { destination: "project", destinationProjectId: "p1" });
    expect(store.feeds.findById("f1")?.project?.name).toBe("Reading");

    store.projects.delete("p1");

    expect(store.feeds.findById("f1")?.destinationProjectId).toBeUndefined();
  });

  it("counts unread entries per feed, leaving out read and decided ones", () => {
    const store = setup();
    store.feedEntries.insert([
      entry("a"),
      entry("b", { readAt: at }),
      entry("c", { outcome: "dismissed", outcomeAt: at }),
      entry("d"),
    ]);

    expect(store.feeds.list().map((f) => f.unreadCount)).toEqual([2]);
    expect(store.feedEntries.countUnread()).toBe(2);
  });
});

describe("feedEntries.purgeOld", () => {
  it("purges old read or decided entries that left the feed, and nothing else", () => {
    const store = setup();
    store.feeds.update("f1", { lastSuccessAt: daysLater(40) });
    const gone = { lastSeenAt: daysLater(1) };
    store.feedEntries.insert([
      entry("old-read", { ...gone, readAt: daysLater(2) }),
      entry("old-dismissed", { ...gone, outcome: "dismissed", outcomeAt: daysLater(2) }),
      entry("old-unread", gone),
      entry("recent-read", { ...gone, readAt: daysLater(35) }),
      entry("still-in-feed", { lastSeenAt: daysLater(40), readAt: daysLater(2) }),
    ]);

    const purged = store.feedEntries.purgeOld(daysLater(10));

    expect(purged).toBe(2);
    expect(store.feedEntries.findByIds(["old-read", "old-dismissed"])).toEqual([]);
    expect(
      store.feedEntries
        .findByIds(["old-unread", "recent-read", "still-in-feed"])
        .map((e) => e.id)
        .sort(),
    ).toEqual(["old-unread", "recent-read", "still-in-feed"]);
  });
});
