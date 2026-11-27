import type { ExtractedArticle } from "@hako/extractors";
import { describe, expect, it } from "vitest";
import { ValidationError } from "../errors.js";
import { createFetchItemHandler } from "../ingestion/fetch-item-handler.js";
import { createProjectService } from "../projects/project-service.js";
import { createIndexItemHandler } from "../search/index-item-handler.js";
import { createTestRuntime, pageItemFetcher, testJobContext, user } from "../testing/index.js";
import { createItemService } from "./item-service.js";

const { ctx } = testJobContext();
const filler = (n: number) =>
  Array.from({ length: n }, (_, i) => `Filler sentence ${i} about gardening and soil.`).join(" ");

function setUp() {
  const runtime = createTestRuntime();
  const items = createItemService(runtime);
  const projects = createProjectService(runtime);

  async function save(
    url: string,
    article: Partial<ExtractedArticle>,
    options: { tags?: string[]; projectId?: string } = {},
  ) {
    const { item } = items.create(user, { url, ...options });
    const handler = createFetchItemHandler({
      store: runtime.store,
      now: runtime.now,
      enqueue: runtime.enqueue,
      fetchItem: pageItemFetcher(
        async (pageUrl) => ({ url: pageUrl, html: "" }),
        async () => ({ contentMd: "", wordCount: 0, ...article }),
      ),
    });
    await handler.run({ itemId: item.id }, ctx);
    runtime.advance();
    return item.id;
  }

  const article = (title: string, contentMd: string) => ({ title, contentMd, wordCount: 500 });
  const ids = (q: string) => items.list({ q }).items.map((i) => i.id);

  return { ...runtime, items, projects, save, article, ids };
}

describe("itemService.list with a text query", () => {
  it("finds words deep in the content, ignoring accents and case", async () => {
    const { save, article, ids } = setUp();
    const id = await save(
      "https://a.example/song",
      article("Music", `${filler(40)}\n\n## Lyrics\n\nUna CANCIÓN sobre el mar.`),
    );
    await save("https://b.example", article("Other", filler(10)));

    expect(ids("cancion")).toEqual([id]);
    expect(ids("Canción")).toEqual([id]);
  });

  it("matches phrases exactly", async () => {
    const { save, article, ids } = setUp();
    const exact = await save("https://a.example", article("A", "The write ahead log is fast."));
    await save("https://b.example", article("B", "Log what you write ahead of time."));

    expect(ids('"write ahead log"')).toEqual([exact]);
  });

  it("treats the last word as a prefix", async () => {
    const { save, article, ids } = setUp();
    const id = await save("https://a.example", article("Databases", "Checkpointing explained."));

    expect(ids("checkp")).toEqual([id]);
    expect(ids("checkp explained")).toEqual([]);
    expect(ids("explained checkp")).toEqual([id]);
  });

  it("requires every word, wherever in the item it appears", async () => {
    const { save, article, ids } = setUp();
    const both = await save("https://a.example", article("SQLite notes", "All about wal mode."));
    await save("https://b.example", article("SQLite basics", "Tables and rows."));

    expect(ids("sqlite wal")).toEqual([both]);
  });

  it("finds a link without content by its title, description, site name and URL", async () => {
    const { save, ids } = setUp();
    const id = await save("https://plotline.example/pricing", {
      title: "Plotline",
      description: "Story planning tool",
      siteName: "Plotline HQ",
    });

    for (const q of ["plotline", "planning", "hq", "pricing"]) expect(ids(q)).toEqual([id]);
  });

  it("finds a link whose fetch failed by its URL", () => {
    const { items, ids, store } = setUp();
    const { item } = items.create(user, { url: "https://broken.example/kafka-guide" });
    store.items.setFetchStatus(item.id, "failed", "fetch_http_4xx");

    expect(ids("kafka")).toEqual([item.id]);
    expect(ids("kafka is:failed")).toEqual([item.id]);
    expect(ids("kafka -is:failed")).toEqual([]);
  });

  it("finds items that only kept the link with is:limited", () => {
    const { items, ids, store } = setUp();
    const { item } = items.create(user, {
      url: "https://www.reddit.com/r/keebs/comments/1/corne/",
    });
    items.create(user, { url: "https://notes.example/corne" });
    store.items.setFetchStatus(item.id, "limited", "challenge_page");

    expect(ids("corne is:limited")).toEqual([item.id]);
    expect(ids("corne -is:limited")).toHaveLength(1);
  });

  it("ranks a title match above a single mention deep in the body", async () => {
    const { save, article, ids } = setUp();
    const body = await save(
      "https://a.example",
      article("Gardening", `${filler(60)}\n\nOnce I used sqlite for this.\n\n${filler(20)}`),
    );
    const title = await save("https://b.example", article("SQLite internals", filler(30)));

    expect(ids("sqlite")).toEqual([title, body]);
  });

  it("combines text with tag, status, project and type filters", async () => {
    const { save, article, ids, items, projects } = setUp();
    const side = projects.create(user, { name: "Side Projects" });
    const tagged = await save("https://a.example", article("Rust a", "ownership"), {
      tags: ["rust"],
      projectId: side.id,
    });
    const plain = await save("https://b.example", article("Rust b", "ownership"));
    items.update(user, plain, { status: "archived" });

    expect(ids("ownership tag:rust")).toEqual([tagged]);
    expect(ids("ownership tag:RUST")).toEqual([tagged]);
    expect(ids("ownership -tag:rust")).toEqual([plain]);
    expect(ids("ownership status:archived")).toEqual([plain]);
    expect(ids("ownership -status:archived")).toEqual([tagged]);
    expect(ids('ownership project:"side projects"')).toEqual([tagged]);
    expect(ids('ownership -project:"side projects"')).toEqual([plain]);
    expect(ids("ownership no:project")).toEqual([plain]);
    expect(ids("ownership is:untagged")).toEqual([plain]);
    expect(ids("ownership -is:untagged")).toEqual([tagged]);
    expect(ids("ownership type:link")).toEqual([]);
    expect(ids("ownership type:article")).toHaveLength(2);
  });

  it("returns nothing for an unknown tag or project, and ignores them when negated", async () => {
    const { save, article, ids } = setUp();
    const id = await save("https://a.example", article("A", "ownership"));

    expect(ids("ownership tag:nope")).toEqual([]);
    expect(ids("ownership project:nope")).toEqual([]);
    expect(ids("ownership -tag:nope -project:nope")).toEqual([id]);
  });

  it("returns up to two snippets per item pointing at the match, with the heading path", async () => {
    const { save, article, items } = setUp();
    const id = await save(
      "https://a.example",
      article(
        "Guide",
        [
          "# Setup\n\n## Install",
          `${filler(20)} Run the installer now.`,
          "# Usage",
          `${filler(20)} The kafka command.`,
          "# More",
          `${filler(20)} Kafka again.`,
          "# Last",
          `${filler(20)} Kafka once more.`,
        ].join("\n\n"),
      ),
    );

    const snippets = items.list({ q: "installer" }).snippets?.get(id) ?? [];

    expect(snippets).toHaveLength(1);
    const [snippet] = snippets;
    expect(snippet?.headingPath).toBe("Setup › Install");
    const match = snippet?.matches[0];
    expect(match && snippet?.text.slice(match.start, match.start + match.length)).toBe("installer");
    expect(items.list({ q: "kafka" }).snippets?.get(id)).toHaveLength(2);
  });

  it("has no snippets for an item that matched only on its own fields", async () => {
    const { save, items } = setUp();
    const id = await save("https://plotline.example", { title: "Plotline" });

    const page = items.list({ q: "plotline" });

    expect(page.items.map((i) => i.id)).toEqual([id]);
    expect(page.snippets?.get(id)).toBeUndefined();
  });

  it("pages relevance results with an offset cursor", async () => {
    const { save, article, items } = setUp();
    for (const n of [1, 2, 3]) await save(`https://a.example/${n}`, article(`Note ${n}`, "kafka"));

    const first = items.list({ q: "kafka", limit: 2 });
    const second = items.list({ q: "kafka", limit: 2, cursor: first.nextCursor });

    expect(first.items).toHaveLength(2);
    expect(second.items).toHaveLength(1);
    expect(second.nextCursor).toBeUndefined();
    expect(new Set([...first.items, ...second.items].map((i) => i.id)).size).toBe(3);
    expect(() => items.list({ q: "kafka", cursor: "garbage" })).toThrow(ValidationError);
  });

  it.each(['"', "*", "-", "AND", "NEAR(", ")", 'sqlite AND "', "NEAR(sqlite wal)", "a*b -c"])(
    "searches %j as words without throwing",
    async (q) => {
      const { save, article, items } = setUp();
      await save("https://a.example", article("SQLite", "wal and near"));

      expect(() => items.list({ q })).not.toThrow();
    },
  );

  it("searches FTS syntax typed by the user as ordinary words", async () => {
    const { save, article, ids } = setUp();
    const id = await save("https://a.example", article("Near the sea", "Waves AND sand."));

    expect(ids("NEAR(")).toEqual([id]);
    expect(ids("waves AND")).toEqual([id]);
    expect(ids('sand)" *')).toEqual([id]);
  });
});

describe("itemService.list with filters only", () => {
  it("lists newest first, like the plain list", async () => {
    const { save, article, ids } = setUp();
    const a = await save("https://a.example", article("A", "x"), { tags: ["rust"] });
    const b = await save("https://b.example", article("B", "x"), { tags: ["rust"] });
    await save("https://c.example", article("C", "x"));

    expect(ids("tag:rust")).toEqual([b, a]);
    expect(ids("   ")).toHaveLength(3);
  });

  it("combines q with the status, project and tag parameters", async () => {
    const { save, article, items } = setUp();
    const a = await save("https://a.example", article("A", "kafka"), { tags: ["x"] });
    await save("https://b.example", article("B", "kafka"));

    expect(items.list({ q: "kafka", tag: "x" }).items.map((i) => i.id)).toEqual([a]);
    expect(items.list({ q: "kafka", status: "archived" }).items).toEqual([]);
  });
});

describe("snippet locations", () => {
  const transcript = (itemId: string) => ({
    itemId,
    language: "en",
    isAutoGenerated: true,
    segments: [
      { start: 0, text: "Welcome." },
      { start: 1122, text: "Now the zeppelin part." },
    ],
    chapters: [{ start: 1000, title: "Later" }],
    updatedAt: new Date("2026-01-01T00:00:00.000Z"),
  });

  it("numbers page passages as paragraphs and gives transcript passages their start time", async () => {
    const { save, article, items, store, ...runtime } = setUp();
    const id = await save(
      "https://a.example",
      article("Talk", `${filler(40)}\n\n## Lyrics\n\nThe zeppelin part.`),
    );
    store.itemTranscripts.replace(transcript(id));
    await createIndexItemHandler({ store, ...runtime }).run({ itemId: id }, ctx);

    const snippets = items.list({ q: "zeppelin" }).snippets?.get(id) ?? [];

    const content = snippets.find((s) => s.time === undefined);
    const spoken = snippets.find((s) => s.time !== undefined);
    expect(content?.paragraph).toBeGreaterThan(0);
    expect(spoken).toMatchObject({ time: 1122 });
    expect(spoken?.paragraph).toBeUndefined();
  });

  it("keeps the page of PDF passages and gives notes no paragraph", () => {
    const { items, store } = setUp();
    const { item } = items.create(user, { url: "https://a.example" });
    store.chunks.replaceForItem(item.id, [{ text: "zeppelin on page seven", page: 7 }]);

    const [snippet] = items.list({ q: "zeppelin" }).snippets?.get(item.id) ?? [];

    expect(snippet?.page).toBe(7);
    expect(snippet?.paragraph).toBeUndefined();
    expect(snippet?.time).toBeUndefined();
  });
});
