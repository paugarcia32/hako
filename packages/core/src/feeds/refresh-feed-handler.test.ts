import { ExternalError } from "@hako/errors";
import type { JobContext } from "@hako/jobs";
import { pino } from "pino";
import { describe, expect, it } from "vitest";
import { createProjectService } from "../projects/project-service.js";
import { createFeedServer, createTestRuntime, posts, rssResponse, user } from "../testing/index.js";
import { createFeedEntryService } from "./feed-entry-service.js";
import { isFailing } from "./feed-rules.js";
import { createFeedService } from "./feed-service.js";
import { createRefreshFeedHandler } from "./refresh-feed-handler.js";

const feedUrl = "https://blog.example.com/feed.xml";
const ctx: JobContext = { jobId: "job-1", attempt: 1, log: pino({ level: "silent" }) };
const hour = 60 * 60 * 1000;

async function setup(destination: "feeds" | "inbox" = "feeds") {
  const runtime = createTestRuntime();
  const server = createFeedServer();
  const deps = { ...runtime, fetchFeed: server.fetchFeed };
  const feeds = createFeedService(deps);
  server.routes.set(feedUrl, rssResponse(feedUrl, "Blog", posts(2), { etag: '"v1"' }));
  const feed = await feeds.subscribe(user, { url: feedUrl, destination });
  const handler = createRefreshFeedHandler(deps);
  const refresh = () => handler.run({ feedId: feed.id }, ctx);
  const fail = (code: string) =>
    handler.onFailed?.({ feedId: feed.id }, { code, message: code }, ctx);
  return {
    runtime,
    server,
    feeds,
    feed,
    refresh,
    fail,
    handler,
    entries: createFeedEntryService(runtime),
    projects: createProjectService(runtime),
  };
}

const newPost = {
  guid: "post-new",
  title: "New post",
  publishedAt: new Date("2026-01-02T00:00:00Z"),
};

describe("refresh_feed", () => {
  it("inserts new entries unread and keeps the read state and outcome of known ones", async () => {
    const { server, refresh, entries, runtime } = await setup();
    const [first, second] = entries.list({ view: "unread" }).entries;
    entries.markRead(user, [first?.id ?? ""], true);
    entries.dismiss(user, [second?.id ?? ""]);
    runtime.advance(hour);
    server.routes.set(
      feedUrl,
      rssResponse(feedUrl, "Blog", [
        newPost,
        ...posts(2).map((p) => ({ ...p, title: `${p.title}!` })),
      ]),
    );

    await refresh();

    const unread = entries.list({ view: "unread" }).entries;
    expect(unread.map((e) => e.guid)).toEqual(["post-new"]);
    const known = runtime.store.feedEntries.findByIds([first?.id ?? "", second?.id ?? ""]);
    expect(known.find((e) => e.id === first?.id)).toMatchObject({ title: "Post 1!" });
    expect(known.find((e) => e.id === first?.id)?.readAt).toBeDefined();
    expect(known.find((e) => e.id === second?.id)?.outcome).toBe("dismissed");
  });

  it("sends the stored ETag and treats a 304 as a success", async () => {
    const { server, refresh, feed, runtime } = await setup();
    runtime.store.feeds.update(feed.id, { consecutiveFailures: 1, lastError: "fetch_timeout" });
    server.routes.set(feedUrl, { kind: "not_modified" });
    runtime.advance(hour);

    await refresh();

    expect(server.requests.at(-1)).toEqual({ url: feedUrl, etag: '"v1"' });
    const after = runtime.store.feeds.findById(feed.id);
    expect(after).toMatchObject({ consecutiveFailures: 0, lastSuccessAt: runtime.now() });
    expect(after?.lastError).toBeUndefined();
  });

  it("keeps the entries of the last document as still in the feed after a 304", async () => {
    const { server, refresh, entries, runtime } = await setup();
    server.routes.set(feedUrl, { kind: "not_modified" });
    runtime.advance(hour);

    await refresh();

    const all = entries.list({ view: "all" }).entries;
    expect(all.every((e) => e.lastSeenAt.getTime() === runtime.now().getTime())).toBe(true);
  });

  it("follows a permanent redirect by storing the new URL", async () => {
    const { server, refresh, feed, runtime } = await setup();
    const moved = "https://new.example.com/feed.xml";
    server.routes.set(feedUrl, rssResponse(moved, "Blog", posts(2), { redirectedFrom: true }));

    await refresh();

    expect(runtime.store.feeds.findById(feed.id)?.url).toBe(moved);
  });

  it("backs off after each failure, is failing after 3, and a success resets it", async () => {
    const { server, refresh, fail, feed, runtime } = await setup();
    const at = () => runtime.store.feeds.findById(feed.id);

    fail("fetch_http_4xx");
    expect(at()?.nextFetchAt).toEqual(new Date(runtime.now().getTime() + 2 * hour));
    fail("fetch_http_4xx");
    expect(at() && isFailing(at() ?? { consecutiveFailures: 0 })).toBe(false);
    fail("fetch_http_4xx");
    expect(at()).toMatchObject({ consecutiveFailures: 3, lastError: "fetch_http_4xx" });
    expect(at()?.nextFetchAt).toEqual(new Date(runtime.now().getTime() + 8 * hour));
    expect(isFailing(at() ?? { consecutiveFailures: 0 })).toBe(true);
    for (let i = 0; i < 3; i++) fail("fetch_http_4xx");
    expect(at()?.nextFetchAt).toEqual(new Date(runtime.now().getTime() + 24 * hour));

    server.routes.set(feedUrl, rssResponse(feedUrl, "Blog", posts(2)));
    await refresh();

    expect(at()).toMatchObject({ consecutiveFailures: 0 });
    expect(at()?.lastError).toBeUndefined();
  });

  it("lets a fetch error reach the job runner", async () => {
    const { server, refresh } = await setup();
    server.routes.set(feedUrl, new ExternalError("fetch_http_5xx", "The site had an error"));

    await expect(refresh()).rejects.toMatchObject({ code: "fetch_http_5xx" });
  });

  it("saves new entries to the Inbox as the feed", async () => {
    const { server, refresh, feed, runtime } = await setup("inbox");
    server.routes.set(feedUrl, rssResponse(feedUrl, "Blog", [newPost, ...posts(2)]));

    await refresh();

    const item = runtime.store.items.findByNormalizedUrl("https://blog.example.com/post-new");
    expect(item).toMatchObject({
      status: "inbox",
      title: "New post",
      source: `feed:${feed.id}`,
      sourceFeed: { id: feed.id, title: "Blog" },
    });
    expect(item?.project).toBeUndefined();
    const [entry] = runtime.store.feedEntries.findByIds([
      ...runtime.store.feedEntries.findIdsByGuid(feed.id, ["post-new"]).values(),
    ]);
    expect(entry).toMatchObject({ outcome: "saved", itemId: item?.id });
    expect(entry?.readAt).toBeDefined();
    expect(
      runtime.store.operations.findById(runtime.store.activity.list().at(-1)?.operationId ?? ""),
    ).toMatchObject({
      actor: `feed:${feed.id}`,
    });
  });

  it("saves new entries to the destination project", async () => {
    const { server, refresh, feeds, feed, projects, runtime } = await setup();
    const project = projects.create(user, { name: "Reading" });
    await feeds.update(user, feed.id, { destination: "project", projectId: project.id });
    server.routes.set(feedUrl, rssResponse(feedUrl, "Blog", [newPost, ...posts(2)]));

    await refresh();

    const item = runtime.store.items.findByNormalizedUrl("https://blog.example.com/post-new");
    expect(item?.project?.id).toBe(project.id);
  });

  it("keeps new entries in Feeds when the destination project is gone", async () => {
    const { server, refresh, feeds, feed, projects, runtime } = await setup();
    const project = projects.create(user, { name: "Reading" });
    await feeds.update(user, feed.id, { destination: "project", projectId: project.id });
    projects.delete(user, project.id, "keep");
    server.routes.set(feedUrl, rssResponse(feedUrl, "Blog", [newPost, ...posts(2)]));

    await refresh();

    expect(runtime.store.items.count({ filters: [] })).toBe(0);
    expect(runtime.store.feedEntries.countUnread()).toBe(3);
  });

  it("treats the first fetch of an imported feed as its backlog", async () => {
    const runtime = createTestRuntime();
    const server = createFeedServer();
    const deps = { ...runtime, fetchFeed: server.fetchFeed };
    const feeds = createFeedService(deps);
    feeds.importOpml(
      user,
      `<?xml version="1.0"?><opml version="2.0"><body><outline text="Blog" xmlUrl="${feedUrl}"/></body></opml>`,
    );
    const [feed] = feeds.list().feeds;
    await feeds.update(user, feed?.id ?? "", { destination: "inbox" });
    server.routes.set(feedUrl, rssResponse(feedUrl, "Real title", posts(12)));

    await createRefreshFeedHandler(deps).run({ feedId: feed?.id ?? "" }, ctx);

    expect(feeds.get(feed?.id ?? "")).toMatchObject({ title: "Real title", unreadCount: 10 });
    expect(runtime.store.items.count({ filters: [] })).toBe(0);
  });

  it("finishes quietly when the feed was unsubscribed", async () => {
    const { handler } = await setup();

    await expect(handler.run({ feedId: "gone" }, ctx)).resolves.toBeUndefined();
  });
});
