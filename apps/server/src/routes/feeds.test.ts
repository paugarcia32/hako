import type { FetchedFeed, FetchFeed } from "@hako/extractors";
import {
  DiscoverFeedResponse,
  Feed,
  FeedEntryListResponse,
  FeedListResponse,
  ItemDetail,
  ItemListResponse,
  ItemStatusCounts,
  OpmlImportResult,
  operationIdHeader,
  SavedEntry,
} from "@hako/schemas";
import { describe, expect, it } from "vitest";
import {
  apiClient,
  createTestApiKey,
  createTestContainer,
  signUpOwner,
  testBaseUrl,
} from "../testing/index.js";

const feedUrl = "https://blog.example.com/feed.xml";

function rss(count: number): FetchedFeed {
  const items = Array.from(
    { length: count },
    (_, i) =>
      `<item><guid>post-${i + 1}</guid><title>Unique headline ${i + 1}</title>
       <link>https://blog.example.com/post-${i + 1}</link>
       <pubDate>${new Date(Date.UTC(2026, 0, 20 - i)).toUTCString()}</pubDate></item>`,
  ).join("");
  return {
    kind: "fetched",
    url: feedUrl,
    redirectedPermanently: false,
    contentType: "application/rss+xml",
    body: `<rss version="2.0"><channel><title>Blog</title><link>https://blog.example.com/</link>
      <description>d</description>${items}</channel></rss>`,
  };
}

const fetchFeed: FetchFeed = async (url) => {
  if (url === feedUrl) return rss(3);
  throw new Error(`no route for ${url}`);
};

async function setUp() {
  const { app } = createTestContainer({ fetchFeed });
  const { cookie } = await signUpOwner(app);
  const api = apiClient(app, cookie);
  const keyApi = async (level: "read" | "add" | "reorganize", canDelete = false) =>
    apiClient(app, (await createTestApiKey(app, cookie, level, canDelete)).key);
  const subscribe = async () =>
    Feed.parse(await (await api.post("/api/feeds", { url: feedUrl })).json());
  const listEntries = async (query = "") =>
    FeedEntryListResponse.parse(await (await api.get(`/api/feed-entries${query}`)).json()).entries;
  return { app, cookie, api, keyApi, subscribe, listEntries };
}

describe("/api/feeds", () => {
  it("discovers, subscribes and lists feeds with unread counts", async () => {
    const { api } = await setUp();

    const discovered = DiscoverFeedResponse.parse(
      await (await api.post("/api/feeds/discover", { url: feedUrl })).json(),
    );
    expect(discovered.feeds).toMatchObject([{ url: feedUrl, title: "Blog", kind: "rss" }]);
    expect(discovered.feeds[0]?.latest).toHaveLength(3);

    const res = await api.post("/api/feeds", { url: feedUrl, destination: "feeds" });
    expect(res.status).toBe(201);
    expect(res.headers.get(operationIdHeader)).toBeTruthy();

    const list = FeedListResponse.parse(await (await api.get("/api/feeds")).json());
    expect(list).toMatchObject({ unreadCount: 3, feeds: [{ title: "Blog", failing: false }] });
  });

  it("answers 409 feed_exists with the feed id", async () => {
    const { api, subscribe } = await setUp();
    const feed = await subscribe();

    const res = await api.post("/api/feeds", { url: feedUrl });

    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({
      error: { code: "feed_exists", details: { id: feed.id } },
    });
  });

  it("validates a project destination", async () => {
    const { api } = await setUp();

    expect((await api.post("/api/feeds", { url: feedUrl, destination: "project" })).status).toBe(
      400,
    );
  });

  it("renames and clears the custom title", async () => {
    const { api, subscribe } = await setUp();
    const feed = await subscribe();

    const renamed = Feed.parse(
      await (await api.patch(`/api/feeds/${feed.id}`, { customTitle: "Mine" })).json(),
    );
    expect(renamed.title).toBe("Mine");
    const cleared = Feed.parse(
      await (await api.patch(`/api/feeds/${feed.id}`, { customTitle: null })).json(),
    );
    expect(cleared.title).toBe("Blog");
  });

  it("refreshes in the background with 202", async () => {
    const { api, subscribe } = await setUp();
    const feed = await subscribe();

    expect((await api.post(`/api/feeds/${feed.id}/refresh`, {})).status).toBe(202);
    expect((await api.post("/api/feeds/refresh", {})).status).toBe(202);
    expect((await api.post("/api/feeds/missing/refresh", {})).status).toBe(404);
  });

  it("exports and imports OPML", async () => {
    const { app, api, cookie, subscribe } = await setUp();
    await subscribe();

    const exported = await api.get("/api/feeds/opml");
    expect(exported.headers.get("content-disposition")).toContain("hako-feeds.opml");
    const xml = await exported.text();
    expect(xml).toContain(feedUrl);

    const form = new FormData();
    form.set(
      "file",
      new File(
        [xml.replace("</body>", '<outline text="New" xmlUrl="https://new.example/rss"/></body>')],
        "feeds.opml",
      ),
    );
    const res = await app.request(`${testBaseUrl}/api/feeds/opml`, {
      method: "POST",
      headers: { Cookie: cookie, Origin: testBaseUrl },
      body: form,
    });
    expect(res.status).toBe(200);
    expect(OpmlImportResult.parse(await res.json())).toEqual({
      added: 1,
      existing: 1,
      invalid: [],
    });
  });

  it("checks the access level of each route", async () => {
    const { keyApi, subscribe } = await setUp();
    const feed = await subscribe();
    const read = await keyApi("read");
    const add = await keyApi("add");
    const reorganize = await keyApi("reorganize");
    const canDelete = await keyApi("reorganize", true);

    expect((await read.get("/api/feeds")).status).toBe(200);
    expect((await read.get("/api/feed-entries")).status).toBe(200);
    expect((await read.get("/api/feeds/opml")).status).toBe(200);
    expect((await read.post("/api/feeds/discover", { url: feedUrl })).status).toBe(403);
    expect((await read.post("/api/feeds", { url: feedUrl })).status).toBe(403);
    expect((await add.post("/api/feeds/discover", { url: feedUrl })).status).toBe(200);
    expect((await add.patch(`/api/feeds/${feed.id}`, { customTitle: "x" })).status).toBe(403);
    expect((await add.post(`/api/feeds/${feed.id}/refresh`, {})).status).toBe(403);
    expect((await add.post("/api/feed-entries/dismiss", { ids: ["x"] })).status).toBe(403);
    expect((await read.post("/api/feed-entries/save", { ids: ["x"] })).status).toBe(403);
    expect((await reorganize.patch(`/api/feeds/${feed.id}`, { customTitle: "x" })).status).toBe(
      200,
    );
    expect((await reorganize.delete(`/api/feeds/${feed.id}`)).status).toBe(403);
    expect((await read.get("/api/settings")).status).toBe(200);
    expect((await reorganize.patch("/api/settings", { feedRefreshMinutes: 15 })).status).toBe(403);
    expect((await canDelete.delete(`/api/feeds/${feed.id}`)).status).toBe(204);
  });
});

describe("/api/feed-entries", () => {
  it("saves an entry into the library with its source feed", async () => {
    const { api, subscribe, listEntries } = await setUp();
    const feed = await subscribe();
    const [entry] = await listEntries();

    const res = await api.post(`/api/feed-entries/${entry?.id}/save`, undefined);

    expect(res.status).toBe(200);
    expect(res.headers.get(operationIdHeader)).toBeTruthy();
    const saved = SavedEntry.parse(await res.json());
    expect(saved).toMatchObject({
      result: "created",
      entry: { outcome: "saved", item: { state: "live" } },
    });
    const item = ItemDetail.parse(
      await (await api.get(`/api/items/${saved.entry.item?.id}`)).json(),
    );
    expect(item.sourceFeed).toEqual({ id: feed.id, title: "Blog" });
  });

  it("marks read, marks all read before a time, dismisses and undismisses", async () => {
    const { api, subscribe, listEntries } = await setUp();
    await subscribe();
    const [first, second] = await listEntries();

    await api.post("/api/feed-entries/read", { ids: [first?.id], read: true });
    expect(await listEntries()).toHaveLength(2);
    await api.post("/api/feed-entries/dismiss", { ids: [second?.id] });
    expect((await listEntries("?view=dismissed")).map((e) => e.id)).toEqual([second?.id]);
    await api.post("/api/feed-entries/undismiss", { ids: [second?.id] });
    expect(await listEntries("?view=all")).toHaveLength(3);
    // Dismissing marked it read, and restoring keeps it read.
    expect(await listEntries()).toHaveLength(1);

    const res = await api.post("/api/feed-entries/read-all", { before: new Date().toISOString() });
    expect(await res.json()).toEqual({ updated: 1 });
    expect(await listEntries()).toHaveLength(0);
  });

  it("rejects a bad view or cursor", async () => {
    const { api } = await setUp();

    expect((await api.get("/api/feed-entries?view=everything")).status).toBe(400);
    expect((await api.get("/api/feed-entries?cursor=zzz")).status).toBe(400);
  });

  it("never shows unsaved entries in item lists, search or counts", async () => {
    const { api, subscribe } = await setUp();
    await subscribe();

    const items = ItemListResponse.parse(await (await api.get("/api/items")).json());
    const search = ItemListResponse.parse(await (await api.get("/api/items?q=headline")).json());
    const grouped = ItemListResponse.parse(
      await (await api.get("/api/items?groupBy=status")).json(),
    );

    expect(items.items).toEqual([]);
    expect(search.items).toEqual([]);
    expect(grouped.groups).toEqual([]);
    expect(ItemStatusCounts.parse(await (await api.get("/api/items/counts")).json())).toEqual({
      all: 0,
      inbox: 0,
      read: 0,
      archived: 0,
    });
  });
});
