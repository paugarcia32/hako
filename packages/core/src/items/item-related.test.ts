import type { ExtractedArticle } from "@hako/extractors";
import { describe, expect, it } from "vitest";
import { NotFoundError } from "../errors.js";
import { createFetchItemHandler } from "../ingestion/fetch-item-handler.js";
import { createTestRuntime, pageItemFetcher, testJobContext, user } from "../testing/index.js";
import { createTrashService } from "../trash/trash-service.js";
import { createItemService } from "./item-service.js";

const { ctx } = testJobContext();

function setUp() {
  const runtime = createTestRuntime();
  const items = createItemService(runtime);

  async function save(url: string, title: string, contentMd = "", tags: string[] = []) {
    const { item } = items.create(user, { url, tags });
    const article: Partial<ExtractedArticle> = { title, contentMd, wordCount: 500 };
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

  const related = (id: string) => items.related(id, 5).map((item) => item.id);
  return { ...runtime, items, save, related };
}

describe("itemService.related", () => {
  it("finds items about the same thing and not unrelated ones", async () => {
    const { save, related } = setUp();
    const crdt = await save(
      "https://a.example/crdt",
      "Local-first software and CRDTs",
      "Local-first apps keep data on the device. CRDTs merge replicas without conflicts, so sync works offline.",
    );
    const sync = await save(
      "https://a.example/sync",
      "Sync engines",
      "A sync engine merges replicas. CRDTs avoid conflicts when devices work offline.",
    );
    await save(
      "https://a.example/bread",
      "Sourdough bread",
      "Feed the starter, fold the dough, bake the bread in a hot oven.",
    );

    expect(related(crdt)).toEqual([sync]);
    expect(related(sync)).toEqual([crdt]);
  });

  it("matches words whatever their accents and case", async () => {
    const { save, related } = setUp();
    const first = await save("https://a.example/1", "Canción del mar", "Una CANCIÓN sobre olas");
    const second = await save("https://a.example/2", "Cancion de olas", "olas y mar");

    expect(related(first)).toEqual([second]);
  });

  it("falls back to shared tags for an item without text", async () => {
    const { save, related } = setUp();
    const bare = await save("https://a.example/bare", "", "", ["aviation"]);
    const tagged = await save("https://a.example/t", "Something else", "", ["aviation"]);
    await save("https://a.example/u", "Unrelated", "", ["cooking"]);

    expect(related(bare)).toEqual([tagged]);
  });

  it("leaves out items in the trash and throws for an item in the trash", async () => {
    const runtime = setUp();
    const { save, related } = runtime;
    const first = await save(
      "https://a.example/1",
      "Zeppelin airships",
      "hydrogen zeppelin airships",
    );
    const second = await save(
      "https://a.example/2",
      "Zeppelin airships",
      "hydrogen zeppelin airships",
    );
    createTrashService(runtime).trash(user, [second]);

    expect(related(first)).toEqual([]);
    expect(() => related(second)).toThrow(NotFoundError);
    expect(() => related("missing")).toThrow(NotFoundError);
  });
});
