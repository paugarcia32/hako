import { describe, expect, it } from "vitest";
import { ForbiddenError, NotFoundError } from "../errors.js";
import { createItemService } from "../items/item-service.js";
import { createProjectService } from "../projects/project-service.js";
import {
  createFeedServer,
  createTestRuntime,
  keyActor,
  posts,
  rssResponse,
  user,
} from "../testing/index.js";
import { createTrashService } from "../trash/trash-service.js";
import { createUndoService } from "../undo/undo-service.js";
import { createFeedEntryService } from "./feed-entry-service.js";
import { createFeedService } from "./feed-service.js";

const feedUrl = "https://blog.example.com/feed.xml";

async function setup(count = 3) {
  const runtime = createTestRuntime();
  const server = createFeedServer();
  const feeds = createFeedService({ ...runtime, fetchFeed: server.fetchFeed });
  server.routes.set(feedUrl, rssResponse(feedUrl, "Blog", posts(count)));
  const feed = await feeds.subscribe(user, { url: feedUrl, destination: "feeds" });
  const entries = createFeedEntryService(runtime);
  const ids = entries.list({ view: "unread" }).entries.map((e) => e.id);
  const lastOperation = () => runtime.store.activity.list().at(-1)?.operationId ?? "";
  return {
    runtime,
    feed,
    feeds,
    entries,
    ids,
    lastOperation,
    items: createItemService(runtime),
    projects: createProjectService(runtime),
    trash: createTrashService(runtime),
    undo: createUndoService(runtime),
  };
}

describe("feedEntryService.list", () => {
  it("pages newest first with a cursor", async () => {
    const { entries } = await setup(5);

    const first = entries.list({ view: "all", limit: 2 });
    const second = entries.list({ view: "all", limit: 2, cursor: first.nextCursor ?? "" });

    expect(first.entries.map((e) => e.guid)).toEqual(["post-1", "post-2"]);
    expect(second.entries.map((e) => e.guid)).toEqual(["post-3", "post-4"]);
  });

  it("filters by feed and view", async () => {
    const { entries, ids } = await setup();
    entries.dismiss(user, [ids[0] ?? ""]);

    expect(entries.list({ view: "dismissed" }).entries.map((e) => e.id)).toEqual([ids[0]]);
    expect(entries.list({ view: "all", feedId: "other" }).entries).toEqual([]);
  });
});

describe("feedEntryService.markRead", () => {
  it("marks entries read and unread", async () => {
    const { entries, ids } = await setup();

    expect(entries.markRead(user, [ids[0] ?? "", ids[1] ?? ""], true)).toBe(2);
    expect(entries.list({ view: "unread" }).entries.map((e) => e.id)).toEqual([ids[2]]);
    expect(entries.markRead(user, [ids[0] ?? ""], false)).toBe(1);
    expect(entries.list({ view: "unread" }).entries).toHaveLength(2);
  });

  it("needs the reorganize level", async () => {
    const { entries, ids } = await setup();

    expect(() => entries.markRead(keyActor("add"), ids, true)).toThrow(ForbiddenError);
  });
});

describe("feedEntryService.markAllRead", () => {
  it("leaves unread the entries fetched after the list was loaded, and can be undone", async () => {
    const { entries, runtime, feed, undo, lastOperation } = await setup(2);
    const seenAt = runtime.now();
    runtime.advance(1000);
    runtime.store.feedEntries.insert([
      {
        id: "late",
        feedId: feed.id,
        guid: "late",
        title: "Late",
        publishedAt: runtime.now(),
        fetchedAt: runtime.now(),
        outcome: "none",
        lastSeenAt: runtime.now(),
      },
    ]);

    expect(entries.markAllRead(user, seenAt)).toBe(2);
    expect(entries.list({ view: "unread" }).entries.map((e) => e.id)).toEqual(["late"]);

    undo.undo(user, lastOperation());
    expect(entries.list({ view: "unread" }).entries).toHaveLength(3);
  });
});

describe("feedEntryService.dismiss", () => {
  it("dismisses (marking read), restores, and undoes", async () => {
    const { entries, ids, runtime, undo, lastOperation } = await setup();
    const id = ids[0] ?? "";

    entries.dismiss(user, [id]);
    expect(runtime.store.feedEntries.findById(id)).toMatchObject({ outcome: "dismissed" });
    expect(runtime.store.feedEntries.findById(id)?.readAt).toBeDefined();
    expect(entries.list({ view: "all" }).entries.map((e) => e.id)).not.toContain(id);

    undo.undo(user, lastOperation());
    expect(runtime.store.feedEntries.findById(id)?.outcome).toBe("none");
    expect(runtime.store.feedEntries.findById(id)?.readAt).toBeUndefined();

    entries.dismiss(user, [id]);
    expect(entries.undismiss(user, [id])).toBe(1);
    expect(runtime.store.feedEntries.findById(id)?.outcome).toBe("none");
  });
});

describe("feedEntryService.save", () => {
  it("creates an item that remembers its feed and keeps the entry as saved", async () => {
    const { entries, ids, runtime, feed } = await setup();

    const [saved] = entries.save(user, [ids[0] ?? ""]);

    expect(saved).toMatchObject({ result: "created", entry: { outcome: "saved" } });
    expect(saved?.entry.readAt).toBeDefined();
    const item = runtime.store.items.findById(saved?.entry.itemId ?? "");
    expect(item).toMatchObject({
      url: "https://blog.example.com/post-1",
      title: "Post 1",
      titleSource: "default",
      status: "inbox",
      sourceFeed: { id: feed.id, title: "Blog" },
    });
    expect(saved?.entry.item).toEqual({ id: item?.id, trashed: false });
  });

  it("saves into a project", async () => {
    const { entries, ids, projects } = await setup();
    const project = projects.create(user, { name: "Reading" });

    const [saved] = entries.save(user, [ids[0] ?? ""], project.id);

    expect(saved?.entry.item?.project?.id).toBe(project.id);
  });

  it("links an item that already exists without moving it", async () => {
    const { entries, ids, items, projects } = await setup();
    const project = projects.create(user, { name: "Reading" });
    const { item } = items.create(user, { url: "https://blog.example.com/post-1" });

    const [saved] = entries.save(user, [ids[0] ?? ""], project.id);

    expect(saved).toMatchObject({ result: "existing", entry: { itemId: item.id } });
    expect(saved?.entry.item?.project).toBeUndefined();
  });

  it("restores a trashed item with the same URL", async () => {
    const { entries, ids, items, trash } = await setup();
    const { item } = items.create(user, { url: "https://blog.example.com/post-1" });
    trash.trash(user, [item.id]);

    const [saved] = entries.save(user, [ids[0] ?? ""]);

    expect(saved).toMatchObject({ result: "restored", entry: { itemId: item.id } });
  });

  it("is undone together with the item it created", async () => {
    const { entries, ids, runtime, undo, lastOperation } = await setup();
    const [saved] = entries.save(user, [ids[0] ?? ""]);

    undo.undo(user, lastOperation());

    expect(runtime.store.items.findById(saved?.entry.itemId ?? "")).toBeUndefined();
    const entry = runtime.store.feedEntries.findById(ids[0] ?? "");
    expect(entry?.outcome).toBe("none");
    expect(entry?.itemId).toBeUndefined();
    expect(entry?.readAt).toBeUndefined();
  });

  it("goes back to no outcome when its item is purged from the trash", async () => {
    const { entries, ids, runtime, trash } = await setup();
    const [saved] = entries.save(user, [ids[0] ?? ""]);
    const itemId = saved?.entry.itemId ?? "";
    trash.trash(user, [itemId]);
    expect(runtime.store.feedEntries.findById(ids[0] ?? "")?.item).toEqual({
      id: itemId,
      trashed: true,
    });

    trash.purge(user, { itemIds: [itemId] });

    const entry = runtime.store.feedEntries.findById(ids[0] ?? "");
    expect(entry?.outcome).toBe("none");
    expect(entry?.itemId).toBeUndefined();
  });

  it("throws NotFoundError for an unknown entry", async () => {
    const { entries } = await setup();

    expect(() => entries.save(user, ["missing"])).toThrow(NotFoundError);
  });
});
