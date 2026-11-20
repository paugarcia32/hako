import { describe, expect, it } from "vitest";
import { ConflictError, ForbiddenError, NotFoundError } from "../errors.js";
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
import { createUndoService } from "../undo/undo-service.js";
import { createFeedEntryService } from "./feed-entry-service.js";
import { refreshFeedJobType } from "./feed-jobs.js";
import { createFeedService } from "./feed-service.js";

const feedUrl = "https://blog.example.com/feed.xml";

function setup() {
  const runtime = createTestRuntime();
  const server = createFeedServer();
  const deps = { ...runtime, fetchFeed: server.fetchFeed };
  return {
    runtime,
    server,
    feeds: createFeedService(deps),
    entries: createFeedEntryService(runtime),
    items: createItemService(runtime),
    projects: createProjectService(runtime),
    undo: createUndoService(runtime),
  };
}

describe("feedService.subscribe", () => {
  it("stores every entry and leaves only the 10 most recent unread", async () => {
    const { server, feeds, entries, runtime } = setup();
    server.routes.set(feedUrl, rssResponse(feedUrl, "Blog", posts(12)));

    const feed = await feeds.subscribe(user, { url: feedUrl, destination: "feeds" });

    expect(feed).toMatchObject({ url: feedUrl, title: "Blog", kind: "rss", unreadCount: 10 });
    const unread = entries.list({ view: "unread" }).entries.map((e) => e.guid);
    expect(unread).toEqual(posts(10).map((p) => p.guid));
    expect(entries.list({ view: "all" }).entries).toHaveLength(12);
    expect(feed.nextFetchAt).toEqual(new Date(runtime.now().getTime() + 60 * 60 * 1000));
  });

  it("refuses a feed that is already followed, with its id", async () => {
    const { server, feeds } = setup();
    server.routes.set(feedUrl, rssResponse(feedUrl, "Blog", posts(1)));
    const first = await feeds.subscribe(user, { url: feedUrl, destination: "feeds" });

    const error = await feeds
      .subscribe(user, { url: feedUrl, destination: "feeds" })
      .catch((err: unknown) => err);

    expect(error).toBeInstanceOf(ConflictError);
    expect(error).toMatchObject({ code: "feed_exists", details: { id: first.id } });
  });

  it("does not save the initial entries even when new posts go to the Inbox", async () => {
    const { server, feeds, runtime } = setup();
    server.routes.set(feedUrl, rssResponse(feedUrl, "Blog", posts(3)));

    await feeds.subscribe(user, { url: feedUrl, destination: "inbox" });

    expect(runtime.store.items.count({ filters: [] })).toBe(0);
  });

  it("re-fetches the URL instead of trusting the client, and refuses a page that is not a feed", async () => {
    const { server, feeds } = setup();
    server.routes.set("https://blog.example.com/", {
      kind: "fetched",
      url: "https://blog.example.com/",
      redirectedPermanently: false,
      body: "<!doctype html><html><body>Hi</body></html>",
      contentType: "text/html",
    });

    await expect(
      feeds.subscribe(user, { url: "https://blog.example.com/", destination: "feeds" }),
    ).rejects.toMatchObject({ code: "not_a_feed" });
  });

  it("needs an existing project for a project destination", async () => {
    const { server, feeds } = setup();
    server.routes.set(feedUrl, rssResponse(feedUrl, "Blog", posts(1)));

    await expect(
      feeds.subscribe(user, { url: feedUrl, destination: "project", projectId: "nope" }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("can be undone, which removes the feed", async () => {
    const { server, feeds, undo, runtime } = setup();
    server.routes.set(feedUrl, rssResponse(feedUrl, "Blog", posts(2)));
    const feed = await feeds.subscribe(user, { url: feedUrl, destination: "feeds" });
    const operation = runtime.store.activity.list().at(-1)?.operationId ?? "";

    undo.undo(user, operation);

    expect(runtime.store.feeds.findById(feed.id)).toBeUndefined();
  });
});

describe("feedService.discover", () => {
  it("marks candidates that are already followed", async () => {
    const { server, feeds } = setup();
    server.routes.set(feedUrl, rssResponse(feedUrl, "Blog", posts(2)));
    const followed = await feeds.subscribe(user, { url: feedUrl, destination: "feeds" });

    const found = await feeds.discover(user, feedUrl);

    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ url: feedUrl, existingFeedId: followed.id });
  });
});

describe("feedService.update", () => {
  it("renames, changes the destination and records an undoable change", async () => {
    const { server, feeds, projects, undo, runtime } = setup();
    server.routes.set(feedUrl, rssResponse(feedUrl, "Blog", posts(1)));
    const feed = await feeds.subscribe(user, { url: feedUrl, destination: "feeds" });
    const project = projects.create(user, { name: "Reading" });

    const updated = await feeds.update(user, feed.id, {
      customTitle: "My blog",
      destination: "project",
      projectId: project.id,
    });

    expect(updated).toMatchObject({
      title: "Blog",
      customTitle: "My blog",
      destination: "project",
      project: { id: project.id },
    });
    undo.undo(user, runtime.store.activity.list().at(-1)?.operationId ?? "");
    const reverted = feeds.get(feed.id);
    expect(reverted.customTitle).toBeUndefined();
    expect(reverted.destination).toBe("feeds");
    expect(reverted.destinationProjectId).toBeUndefined();
  });

  it("validates a new URL as a feed and resets the failures", async () => {
    const { server, feeds, runtime } = setup();
    server.routes.set(feedUrl, rssResponse(feedUrl, "Blog", posts(1)));
    const feed = await feeds.subscribe(user, { url: feedUrl, destination: "feeds" });
    runtime.store.feeds.update(feed.id, { consecutiveFailures: 4, lastError: "fetch_http_4xx" });
    const moved = "https://blog.example.com/new.xml";
    server.routes.set(moved, rssResponse(moved, "Blog", posts(1)));

    const updated = await feeds.update(user, feed.id, { url: moved });

    expect(updated).toMatchObject({ url: moved, consecutiveFailures: 0 });
    expect(updated.lastError).toBeUndefined();
    expect(runtime.enqueued.at(-1)).toMatchObject({ type: refreshFeedJobType });
  });
});

describe("feedService.unsubscribe", () => {
  it("needs Can delete", async () => {
    const { server, feeds } = setup();
    server.routes.set(feedUrl, rssResponse(feedUrl, "Blog", posts(1)));
    const feed = await feeds.subscribe(user, { url: feedUrl, destination: "feeds" });

    expect(() => feeds.unsubscribe(keyActor("reorganize"), feed.id)).toThrow(ForbiddenError);
  });

  it("deletes the feed and its entries; saved items stay without their source", async () => {
    const { server, feeds, entries, runtime } = setup();
    server.routes.set(feedUrl, rssResponse(feedUrl, "Blog", posts(2)));
    const feed = await feeds.subscribe(user, { url: feedUrl, destination: "feeds" });
    const [entry] = entries.list({ view: "unread" }).entries;
    const [saved] = entries.save(user, [entry?.id ?? ""]);
    const itemId = saved?.entry.itemId ?? "";

    feeds.unsubscribe(user, feed.id);

    expect(runtime.store.feeds.findById(feed.id)).toBeUndefined();
    expect(runtime.store.feedEntries.findById(entry?.id ?? "")).toBeUndefined();
    const item = runtime.store.items.findById(itemId);
    expect(item).toBeDefined();
    expect(item?.sourceFeed).toBeUndefined();
  });
});

describe("feedService OPML", () => {
  const opml = (outlines: string) =>
    `<?xml version="1.0"?><opml version="2.0"><head/><body>${outlines}</body></opml>`;

  it("subscribes each new URL, reports existing and invalid ones, and enqueues the first fetch", async () => {
    const { server, feeds, runtime } = setup();
    server.routes.set(feedUrl, rssResponse(feedUrl, "Blog", posts(1)));
    await feeds.subscribe(user, { url: feedUrl, destination: "feeds" });

    const result = feeds.importOpml(
      user,
      opml(`
        <outline text="Blog" xmlUrl="${feedUrl}"/>
        <outline text="Tech"><outline text="New one" xmlUrl="https://new.example/rss"/></outline>
        <outline text="Broken" xmlUrl="not a url"/>
        <outline text="Video" xmlUrl="https://www.youtube.com/feeds/videos.xml?channel_id=UC1"/>`),
    );

    expect(result).toEqual({
      added: 2,
      existing: 1,
      invalid: [{ url: "not a url", reason: "invalid_url" }],
    });
    const list = feeds.list().feeds;
    expect(list.map((f) => [f.title, f.kind, f.destination])).toEqual([
      ["Blog", "rss", "feeds"],
      ["New one", "rss", "feeds"],
      ["Video", "youtube", "feeds"],
    ]);
    expect(runtime.enqueued.filter((j) => j.type === refreshFeedJobType)).toHaveLength(2);
  });

  it("refuses more than 1000 feeds", () => {
    const { feeds } = setup();
    const many = Array.from(
      { length: 1001 },
      (_, i) => `<outline text="f${i}" xmlUrl="https://f${i}.example/rss"/>`,
    ).join("");

    expect(() => feeds.importOpml(user, opml(many))).toThrow(
      expect.objectContaining({ code: "too_many_feeds" }),
    );
  });

  it("exports what it imports", async () => {
    const { server, feeds } = setup();
    server.routes.set(feedUrl, rssResponse(feedUrl, "Blog", posts(1)));
    await feeds.subscribe(user, { url: feedUrl, destination: "feeds", customTitle: "Mine" });

    const exported = feeds.exportOpml();
    const other = setup();
    const result = other.feeds.importOpml(user, exported);

    expect(result.added).toBe(1);
    expect(other.feeds.list().feeds.map((f) => [f.url, f.title])).toEqual([[feedUrl, "Mine"]]);
  });
});
