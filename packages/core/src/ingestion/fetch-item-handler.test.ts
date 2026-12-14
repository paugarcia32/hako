import { ExternalError } from "@hako/errors";
import {
  chunkerVersion,
  createPageFetcher,
  type ExtractedArticle,
  type FetchPage,
  type HttpTransport,
  type ResolveHost,
  type StrategyResult,
} from "@hako/extractors";
import { createJobRunner } from "@hako/jobs";
import { pino } from "pino";
import { describe, expect, it } from "vitest";
import { createItemService } from "../items/item-service.js";
import { createTestRuntime, pageItemFetcher, testJobContext, user } from "../testing/index.js";
import { createTrashService } from "../trash/trash-service.js";
import { enqueuePendingFetches } from "./enqueue-pending-fetches.js";
import { createFetchItemHandler } from "./fetch-item-handler.js";
import { fetchItemJobType } from "./fetch-item-job.js";

const { ctx } = testJobContext();

const longArticle: ExtractedArticle = {
  title: "Understanding WAL",
  description: "How it works",
  siteName: "Field Notes",
  faviconUrl: "https://notes.example/favicon.png",
  imageUrl: "https://notes.example/cover.png",
  lang: "en",
  contentMd: "# WAL\n\nBody",
  wordCount: 450,
};

function setUp(article: ExtractedArticle = longArticle) {
  const runtime = createTestRuntime();
  const fetched: string[] = [];
  const fetchPage: FetchPage = async (url) => {
    fetched.push(url);
    return { url, html: "<html></html>" };
  };
  const handler = createFetchItemHandler({
    store: runtime.store,
    now: runtime.now,
    enqueue: runtime.enqueue,
    fetchItem: pageItemFetcher(fetchPage, async () => article),
  });
  const items = createItemService(runtime);
  return { ...runtime, items, handler, fetched };
}

describe("fetch_item handler", () => {
  it("stores the metadata, the extracted title and the content of an article", async () => {
    const { items, handler, advance, now } = setUp();
    const { item } = items.create(user, { url: "https://notes.example/wal" });
    advance();

    await handler.run({ itemId: item.id }, ctx);

    const { item: fetched, content } = items.getWithContent(item.id);
    expect(fetched).toMatchObject({
      title: "Understanding WAL",
      titleSource: "extracted",
      type: "article",
      description: "How it works",
      siteName: "Field Notes",
      faviconUrl: "https://notes.example/favicon.png",
      imageUrl: "https://notes.example/cover.png",
      language: "en",
      fetchStatus: "ok",
      fetchedAt: now(),
    });
    expect(content).toEqual({
      itemId: item.id,
      contentMd: "# WAL\n\nBody",
      wordCount: 450,
      extractedAt: now(),
      indexVersion: chunkerVersion,
    });
  });

  it("keeps a short page as a link without content", async () => {
    const { items, handler } = setUp({ title: "Plotline", contentMd: "Start free", wordCount: 2 });
    const { item } = items.create(user, { url: "https://plotline.example" });

    await handler.run({ itemId: item.id }, ctx);

    const { item: fetched, content } = items.getWithContent(item.id);
    expect(fetched).toMatchObject({ type: "link", title: "Plotline", fetchStatus: "ok" });
    expect(content).toBeUndefined();
  });

  it("saves a video with its duration and keeps its text searchable", async () => {
    const { items, handler, store } = setUp({
      ...longArticle,
      kind: "video",
      durationSeconds: 754,
    });
    const { item } = items.create(user, { url: "https://youtu.be/abc" });

    await handler.run({ itemId: item.id }, ctx);

    const { item: fetched, content } = items.getWithContent(item.id);
    expect(fetched).toMatchObject({ type: "video", durationSeconds: 754 });
    expect(content?.wordCount).toBe(450);
    expect(store.chunks.listForItem(item.id).length).toBeGreaterThan(0);
  });

  it("saves a post, even when it has little text", async () => {
    const { items, handler } = setUp({
      title: "A post",
      contentMd: "hi",
      wordCount: 1,
      kind: "post",
    });
    const { item } = items.create(user, { url: "https://x.com/user/status/1" });

    await handler.run({ itemId: item.id }, ctx);

    const { item: fetched, content } = items.getWithContent(item.id);
    expect(fetched.type).toBe("post");
    expect(content).toBeUndefined();
  });

  it("keeps the short text a site's API returned and makes it searchable", async () => {
    const runtime = createTestRuntime();
    const post: StrategyResult = {
      via: "x",
      title: "Shellie Hu on X: “portfolio in progress”",
      contentMd: "portfolio in progress milestone 2!",
      wordCount: 5,
      kind: "video",
    };
    const handler = createFetchItemHandler({
      store: runtime.store,
      now: runtime.now,
      enqueue: runtime.enqueue,
      fetchItem: async () => ({ status: "ok", result: post, tried: ["x"], imageCandidates: [] }),
    });
    const items = createItemService(runtime);
    const { item } = items.create(user, { url: "https://x.com/shellwetwit1/status/1" });

    await handler.run({ itemId: item.id }, ctx);

    const { item: fetched, content } = items.getWithContent(item.id);
    expect(fetched.type).toBe("video");
    expect(content).toMatchObject({
      contentMd: "portfolio in progress milestone 2!",
      wordCount: 5,
    });
    expect(runtime.store.chunks.listForItem(item.id).length).toBeGreaterThan(0);
  });

  it("clears the duration when a refetch no longer finds it", async () => {
    const runtime = setUp({ ...longArticle, kind: "video", durationSeconds: 60 });
    const { item } = runtime.items.create(user, { url: "https://youtu.be/abc" });
    await runtime.handler.run({ itemId: item.id }, ctx);
    const again = createFetchItemHandler({
      store: runtime.store,
      now: runtime.now,
      enqueue: runtime.enqueue,
      fetchItem: pageItemFetcher(
        async (url) => ({ url, html: "" }),
        async () => ({ ...longArticle, kind: "video" }),
      ),
    });

    await again.run({ itemId: item.id }, ctx);

    expect(runtime.items.getWithContent(item.id).item.durationSeconds).toBeUndefined();
  });

  it("indexes the content as chunks with their heading path", async () => {
    const { items, handler, store } = setUp({
      ...longArticle,
      contentMd: "# WAL\n\n## Checkpoints\n\nPages are copied back.",
    });
    const { item } = items.create(user, { url: "https://notes.example/wal" });

    await handler.run({ itemId: item.id }, ctx);

    expect(store.chunks.listForItem(item.id)).toMatchObject([
      { position: 0, text: "Pages are copied back.", headingPath: "WAL › Checkpoints" },
    ]);
  });

  it("replaces the chunks on refetch and removes them when the page is no longer an article", async () => {
    const runtime = setUp();
    const { item } = runtime.items.create(user, { url: "https://notes.example/wal" });
    await runtime.handler.run({ itemId: item.id }, ctx);
    const rewritten = createFetchItemHandler({
      store: runtime.store,
      now: runtime.now,
      enqueue: runtime.enqueue,
      fetchItem: pageItemFetcher(
        async (url) => ({ url, html: "" }),
        async () => ({ ...longArticle, contentMd: "Rewritten body" }),
      ),
    });
    const stub = createFetchItemHandler({
      store: runtime.store,
      now: runtime.now,
      enqueue: runtime.enqueue,
      fetchItem: pageItemFetcher(
        async (url) => ({ url, html: "" }),
        async () => ({ title: "Gone", contentMd: "Moved", wordCount: 1 }),
      ),
    });

    await rewritten.run({ itemId: item.id }, ctx);
    const afterRefetch = runtime.store.chunks.listForItem(item.id).map((c) => c.text);
    await stub.run({ itemId: item.id }, ctx);

    expect(afterRefetch).toEqual(["Rewritten body"]);
    expect(runtime.store.chunks.listForItem(item.id)).toEqual([]);
  });

  it("keeps a title the user edited", async () => {
    const { items, handler } = setUp();
    const { item } = items.create(user, { url: "https://notes.example/wal" });
    items.update(user, item.id, { title: "My own title" });

    await handler.run({ itemId: item.id }, ctx);

    expect(items.get(item.id)).toMatchObject({ title: "My own title", titleSource: "user" });
  });

  it("fetches the new URL when the URL changes while the old one is being fetched", async () => {
    const runtime = createTestRuntime();
    const items = createItemService(runtime);
    const { item } = items.create(user, { url: "https://old.example/page" });
    const fetched: string[] = [];
    const fetchPage: FetchPage = async (url) => {
      fetched.push(url);
      if (fetched.length === 1) items.update(user, item.id, { url: "https://new.example/page" });
      return { url, html: url };
    };
    const handler = createFetchItemHandler({
      store: runtime.store,
      now: runtime.now,
      enqueue: runtime.enqueue,
      fetchItem: pageItemFetcher(fetchPage, async (html) => ({
        ...longArticle,
        title: `Read from ${html}`,
      })),
    });

    await handler.run({ itemId: item.id }, ctx);

    expect(fetched).toEqual(["https://old.example/page", "https://new.example/page"]);
    expect(items.get(item.id)).toMatchObject({
      url: "https://new.example/page",
      title: "Read from https://new.example/page",
    });
  });

  it("keeps the default title when the page has none", async () => {
    const { items, handler } = setUp({ contentMd: "", wordCount: 0, description: "No title" });
    const { item } = items.create(user, { url: "https://notes.example/untitled" });

    await handler.run({ itemId: item.id }, ctx);

    expect(items.get(item.id)).toMatchObject({
      title: "notes.example/untitled",
      titleSource: "default",
      description: "No title",
    });
  });

  it("finishes quietly when the item is in the trash", async () => {
    const runtime = setUp();
    const { items, handler, fetched } = runtime;
    const { item } = items.create(user, { url: "https://notes.example/wal" });
    createTrashService(runtime).trashOne(user, item.id);

    await expect(handler.run({ itemId: item.id }, ctx)).resolves.toBeUndefined();
    expect(fetched).toEqual([]);
  });

  it("lets a fetch error reach the runner and marks the item failed on the final failure", async () => {
    const { items, handler, store } = setUp();
    const { item } = items.create(user, { url: "https://notes.example/missing" });
    const failing = createFetchItemHandler({
      store,
      now: () => new Date(),
      enqueue: () => true,
      fetchItem: pageItemFetcher(
        async () => {
          throw new ExternalError("fetch_http_4xx", "Not found", {}, { retryable: false });
        },
        async () => longArticle,
      ),
    });

    await expect(failing.run({ itemId: item.id }, ctx)).rejects.toMatchObject({
      code: "fetch_http_4xx",
    });
    expect(items.get(item.id).fetchStatus).toBe("pending");

    handler.onFailed?.(
      { itemId: item.id },
      { code: "fetch_http_4xx", message: "Not found" },
      store,
      ctx,
    );

    expect(items.get(item.id)).toMatchObject({
      fetchStatus: "failed",
      fetchError: "fetch_http_4xx",
      type: "link",
    });
  });

  it("writes no activity rows", async () => {
    const { items, handler, store } = setUp();
    const { item } = items.create(user, { url: "https://notes.example/wal" });

    await handler.run({ itemId: item.id }, ctx);

    expect(store.activity.list().map((a) => a.action)).toEqual(["item.created"]);
  });
});

describe("fetch_item progress and errors", () => {
  it("reports fetching the page, then extracting the text", async () => {
    const { items, handler } = setUp();
    const { item } = items.create(user, { url: "https://notes.example/wal" });
    const { ctx: tracked, progress } = testJobContext();

    await handler.run({ itemId: item.id }, tracked);

    expect(progress).toEqual([{ step: "fetching_page" }, { step: "extracting_text" }]);
  });

  const publicHost: ResolveHost = async () => ["93.184.216.34"];
  const unresolvable: ResolveHost = async () => {
    throw Object.assign(new Error("getaddrinfo ENOTFOUND"), { code: "ENOTFOUND" });
  };
  const forbidden: HttpTransport = async () => ({
    status: 403,
    header: () => undefined,
    body: (async function* () {})(),
    discard: () => {},
  });
  const hanging: HttpTransport = ({ signal }) =>
    new Promise((_resolve, reject) => {
      signal.addEventListener("abort", () => reject(signal.reason));
    });

  it.each([
    [
      "a 403",
      "https://medium.com/@me/post",
      createPageFetcher({ allowPrivate: false, resolveHost: publicHost, transport: forbidden }),
      { code: "fetch_http_4xx", details: { httpStatus: 403, host: "medium.com" } },
    ],
    [
      "a DNS failure",
      "https://wiki.home.lan/runbooks",
      createPageFetcher({ allowPrivate: false, resolveHost: unresolvable }),
      { code: "fetch_dns", details: { host: "wiki.home.lan" } },
    ],
    [
      "a timeout",
      "https://slow.example/",
      createPageFetcher({
        allowPrivate: false,
        resolveHost: publicHost,
        transport: hanging,
        timeoutMs: 20,
      }),
      { code: "fetch_timeout", details: { host: "slow.example", timeoutMs: 20 } },
    ],
  ])(
    "stores the code and public details of %s on the job",
    async (_name, url, fetchPage, error) => {
      const runtime = createTestRuntime();
      const runner = createJobRunner({
        stores: runtime.stores,
        log: pino({ level: "silent" }),
        now: runtime.now,
        newId: runtime.newId,
      });
      runner.register(
        fetchItemJobType,
        createFetchItemHandler({
          store: runtime.store,
          now: runtime.now,
          enqueue: runtime.enqueue,
          fetchItem: pageItemFetcher(fetchPage, async () => longArticle),
        }),
      );
      const items = createItemService({ ...runtime, enqueue: runner.enqueueFor(runtime.userId) });
      const { item } = items.create(user, { url });

      await runner.runDue();

      const job = runtime.store.jobs.latestForTarget(fetchItemJobType, "item", item.id);
      expect(job?.error).toEqual(error);
    },
  );
});

describe("fetch_item with a page that hides its content", () => {
  const placeholder =
    "<html><head><title>notes.example</title></head><body><p>Please wait</p></body></html>";

  function limitedSetUp() {
    const runtime = createTestRuntime();
    const handler = createFetchItemHandler({
      store: runtime.store,
      now: runtime.now,
      enqueue: runtime.enqueue,
      fetchItem: pageItemFetcher(async (url) => ({ url, html: placeholder })),
    });
    return { ...runtime, handler, items: createItemService(runtime) };
  }

  it("saves the item as limited with the reason and what was tried", async () => {
    const { items, handler } = limitedSetUp();
    const { item } = items.create(user, { url: "https://notes.example/wal" });
    const { ctx: tracked, progress } = testJobContext();

    await handler.run({ itemId: item.id }, tracked);

    expect(items.get(item.id)).toMatchObject({
      fetchStatus: "limited",
      fetchError: "generic_page",
      fetchedVia: "page",
      fetchTried: ["page", "oembed", "metadata"],
      type: "link",
    });
    expect(progress).toEqual([
      { step: "fetching_page" },
      { step: "extracting_text" },
      { step: "reading_metadata" },
    ]);
  });

  it("keeps a title the user edited", async () => {
    const { items, handler } = limitedSetUp();
    const { item } = items.create(user, { url: "https://notes.example/wal" });
    items.update(user, item.id, { title: "My own title" });

    await handler.run({ itemId: item.id }, ctx);

    expect(items.get(item.id)).toMatchObject({ fetchStatus: "limited", title: "My own title" });
  });

  it("is not fetched again by itself at startup", async () => {
    const { items, handler, store, enqueue } = limitedSetUp();
    const { item } = items.create(user, { url: "https://notes.example/wal" });
    await handler.run({ itemId: item.id }, ctx);

    expect(enqueuePendingFetches({ store, enqueue })).toBe(0);
  });

  it("keeps the favicon it had when the new result has none", async () => {
    const { items, store, now } = limitedSetUp();
    const { item } = items.create(user, { url: "https://notes.example/wal" });
    const withIcon = createFetchItemHandler({
      store,
      now,
      enqueue: () => true,
      fetchItem: pageItemFetcher(
        async (url) => ({ url, html: "" }),
        async () => longArticle,
      ),
    });
    const withoutIcon = createFetchItemHandler({
      store,
      now,
      enqueue: () => true,
      fetchItem: pageItemFetcher(
        async (url) => ({ url, html: "" }),
        async () => ({ ...longArticle, faviconUrl: undefined }),
      ),
    });

    await withIcon.run({ itemId: item.id }, ctx);
    await withoutIcon.run({ itemId: item.id }, ctx);

    expect(items.get(item.id).faviconUrl).toBe("https://notes.example/favicon.png");
  });

  it("clears the limited state when a later fetch reads the page", async () => {
    const { items, handler, store, now } = limitedSetUp();
    const { item } = items.create(user, { url: "https://notes.example/wal" });
    await handler.run({ itemId: item.id }, ctx);
    const readable = createFetchItemHandler({
      store,
      now,
      enqueue: () => true,
      fetchItem: pageItemFetcher(
        async (url) => ({ url, html: "" }),
        async () => longArticle,
      ),
    });

    await readable.run({ itemId: item.id }, ctx);

    const fetched = items.get(item.id);
    expect(fetched).toMatchObject({ fetchStatus: "ok", fetchedVia: "page" });
    expect(fetched.fetchError).toBeUndefined();
  });
});

describe("enqueuePendingFetches", () => {
  it("enqueues a fetch for every pending item", async () => {
    const { items, handler, store, enqueue, enqueued } = setUp();
    const a = items.create(user, { url: "https://a.example" }).item;
    const b = items.create(user, { url: "https://b.example" }).item;
    await handler.run({ itemId: a.id }, ctx);
    enqueued.length = 0;

    expect(enqueuePendingFetches({ store, enqueue })).toBe(1);
    expect(enqueued).toEqual([
      {
        type: "fetch_item",
        payload: { itemId: b.id },
        dedupeKey: `fetch_item:${b.id}`,
        target: { kind: "item", id: b.id },
      },
    ]);
  });
});

describe("fetch_item handler: author, date and transcript", () => {
  const filler = (n: number) =>
    Array.from({ length: n }, (_, i) => `Filler sentence ${i} about gardening and soil.`).join(" ");
  const transcript = {
    language: "en",
    auto: true,
    segments: [
      { start: 0, text: "Welcome to the show about zeppelins." },
      { start: 30, text: "Now the second part about quokkas." },
    ],
    chapters: [
      { start: 0, title: "Intro" },
      { start: 30, title: "Marsupials" },
    ],
  };
  const video: ExtractedArticle = {
    title: "A talk",
    contentMd: "",
    wordCount: 0,
    kind: "video",
    author: "Ada Lovelace",
    publishedAt: "2026-03-01T10:00:00.000Z",
    transcript,
  };

  function handlerFor(runtime: ReturnType<typeof setUp>, article: ExtractedArticle) {
    return createFetchItemHandler({
      store: runtime.store,
      now: runtime.now,
      enqueue: () => true,
      fetchItem: pageItemFetcher(
        async (url) => ({ url, html: "" }),
        async () => article,
      ),
    });
  }

  it("saves the author, publication date and transcript", async () => {
    const runtime = setUp(video);
    const { item } = runtime.items.create(user, { url: "https://video.example/a" });

    await runtime.handler.run({ itemId: item.id }, ctx);

    expect(runtime.items.get(item.id)).toMatchObject({
      author: "Ada Lovelace",
      publishedAt: new Date("2026-03-01T10:00:00.000Z"),
    });
    const { auto, ...stored } = transcript;
    expect(runtime.store.itemTranscripts.find(item.id)).toMatchObject({
      ...stored,
      isAutoGenerated: auto,
    });
  });

  it("clears them when a refetch no longer finds them", async () => {
    const runtime = setUp(video);
    const { item } = runtime.items.create(user, { url: "https://video.example/a" });
    await runtime.handler.run({ itemId: item.id }, ctx);

    await handlerFor(runtime, { title: "A talk", contentMd: "", wordCount: 0, kind: "video" }).run(
      { itemId: item.id },
      ctx,
    );

    const refetched = runtime.items.get(item.id);
    expect(refetched.author).toBeUndefined();
    expect(refetched.publishedAt).toBeUndefined();
    expect(runtime.store.itemTranscripts.find(item.id)).toBeUndefined();
    expect(runtime.store.chunks.listForItem(item.id)).toEqual([]);
  });

  it("replaces the transcript on a refetch", async () => {
    const runtime = setUp(video);
    const { item } = runtime.items.create(user, { url: "https://video.example/a" });
    await runtime.handler.run({ itemId: item.id }, ctx);

    const next = { ...transcript, language: "es", auto: false };
    await handlerFor(runtime, { ...video, transcript: next }).run({ itemId: item.id }, ctx);

    expect(runtime.store.itemTranscripts.find(item.id)).toMatchObject({
      language: "es",
      isAutoGenerated: false,
    });
  });

  it("makes the transcript searchable, with its chapter as the heading", async () => {
    const runtime = setUp(video);
    const { item } = runtime.items.create(user, { url: "https://video.example/a" });
    await runtime.handler.run({ itemId: item.id }, ctx);

    expect(runtime.items.list({ q: "quokkas" }).items.map((i) => i.id)).toEqual([item.id]);
    expect(runtime.store.chunks.listForItem(item.id).map((c) => c.headingPath)).toEqual([
      "Intro",
      "Marsupials",
    ]);
  });

  it("indexes the page text and the transcript together", async () => {
    const runtime = setUp({
      ...video,
      contentMd: `# Notes

${filler(40)} wombat`,
      wordCount: 450,
    });
    const { item } = runtime.items.create(user, { url: "https://video.example/a" });
    await runtime.handler.run({ itemId: item.id }, ctx);

    expect(runtime.items.list({ q: "wombat" }).items.map((i) => i.id)).toEqual([item.id]);
    expect(runtime.items.list({ q: "zeppelins" }).items.map((i) => i.id)).toEqual([item.id]);
  });

  it("keeps pasted text as the content and leaves its chunks alone", async () => {
    const runtime = setUp(video);
    const { item } = runtime.items.create(user, { url: "https://video.example/a" });
    runtime.items.setContent(user, item.id, "my pasted words about wombats");

    await runtime.handler.run({ itemId: item.id }, ctx);

    expect(runtime.items.getWithContent(item.id).content?.contentMd).toContain("pasted words");
    expect(runtime.items.list({ q: "wombats" }).items.map((i) => i.id)).toEqual([item.id]);
  });
});
