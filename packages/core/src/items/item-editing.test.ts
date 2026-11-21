import { describe, expect, it } from "vitest";
import { ConflictError, ForbiddenError, ValidationError } from "../errors.js";
import { createFetchItemHandler } from "../ingestion/fetch-item-handler.js";
import { trackOperations } from "../operations/operation-tracking.js";
import {
  createTestRuntime,
  keyActor,
  pageItemFetcher,
  testJobContext,
  user,
} from "../testing/index.js";
import { createTrashService } from "../trash/trash-service.js";
import { createUndoService } from "../undo/undo-service.js";
import { createItemService } from "./item-service.js";

const article = {
  title: "Fetched title",
  description: "Fetched description",
  contentMd: Array.from({ length: 150 }, (_, i) => `word${i}`).join(" "),
  wordCount: 150,
};
const placeholder =
  "<html><head><title>notes.example</title></head><body><p>Please wait</p></body></html>";
const pastedText = Array.from({ length: 120 }, () => "keyboard").join(" ");

function setUp() {
  const runtime = createTestRuntime();
  const items = createItemService(runtime);
  const undo = createUndoService(runtime);
  const trash = createTrashService(runtime);
  const { ctx } = testJobContext();
  const fetchWith = async (id: string, html?: string) => {
    const handler = createFetchItemHandler({
      store: runtime.store,
      now: runtime.now,
      enqueue: runtime.enqueue,
      fetchItem: html
        ? pageItemFetcher(async (url) => ({ url, html }))
        : pageItemFetcher(
            async (url) => ({ url, html: "" }),
            async () => article,
          ),
    });
    await handler.run({ itemId: id }, ctx);
  };
  function op(work: () => unknown): string {
    const last = trackOperations(work).operations.at(-1);
    if (!last) throw new Error("The mutation created no operation");
    return last.id;
  }
  const save = (url = "https://notes.example/wal") => items.create(user, { url }).item;
  return { ...runtime, items, undo, trash, fetchWith, op, save };
}

describe("editing the description", () => {
  it("sets and clears it, marks it edited, and undo restores both", async () => {
    const { items, undo, op, save, fetchWith } = setUp();
    const item = save();
    await fetchWith(item.id);

    const edit = op(() => items.update(user, item.id, { description: "  Mine  " }));
    expect(items.get(item.id)).toMatchObject({
      description: "Mine",
      editedFields: ["description"],
    });
    items.update(user, item.id, { description: "" });
    expect(items.get(item.id).description).toBeUndefined();

    const clear = op(() => items.update(user, item.id, { description: "Again" }));
    undo.undo(user, clear);
    expect(items.get(item.id).description).toBeUndefined();
    expect(() => undo.undo(user, edit)).toThrow();
  });

  it("keeps an edited title and description when the item is fetched again", async () => {
    const { items, save, fetchWith } = setUp();
    const item = save();
    items.update(user, item.id, { title: "My title", description: "My words" });

    await fetchWith(item.id);

    expect(items.get(item.id)).toMatchObject({
      title: "My title",
      description: "My words",
      editedFields: ["title", "description"],
    });
  });
});

describe("changing the URL", () => {
  it("normalizes it, fetches the item again and undo puts the old one back", () => {
    const { items, undo, op, save, store, enqueued } = setUp();
    const item = save();
    store.items.setFetchStatus(item.id, "ok");
    enqueued.length = 0;

    const change = op(() =>
      items.update(user, item.id, { url: "https://notes.example/new?utm_source=x" }),
    );

    expect(items.get(item.id)).toMatchObject({
      url: "https://notes.example/new?utm_source=x",
      urlNormalized: "https://notes.example/new",
      fetchStatus: "pending",
    });
    expect(enqueued.map((j) => j.payload)).toEqual([{ itemId: item.id }]);

    undo.undo(user, change);
    expect(items.get(item.id).url).toBe("https://notes.example/wal");
    expect(enqueued).toHaveLength(2);
  });

  it("does nothing for the same URL", () => {
    const { items, save, store } = setUp();
    const item = save();
    const before = store.activity.list().length;

    items.update(user, item.id, { url: "https://notes.example/wal?utm_source=x" });

    expect(store.activity.list()).toHaveLength(before);
  });

  it("refuses a URL another item has, saying whether that one is in the trash", () => {
    const { items, trash, save } = setUp();
    const item = save();
    const live = save("https://notes.example/live");
    const gone = save("https://notes.example/gone");
    trash.trashOne(user, gone.id);

    const conflict = (url: string) => {
      try {
        items.update(user, item.id, { url });
      } catch (err) {
        return err;
      }
      return undefined;
    };

    expect(conflict(live.url ?? "")).toMatchObject({
      code: "item_exists",
      details: { id: live.id, inTrash: false },
    });
    expect(conflict(gone.url ?? "")).toMatchObject({
      code: "item_exists",
      details: { id: gone.id, inTrash: true },
    });
    expect(conflict(live.url ?? "")).toBeInstanceOf(ConflictError);
    expect(items.get(item.id).url).toBe("https://notes.example/wal");
  });

  it("can't be undone once another item took the old URL", () => {
    const { items, undo, op, save } = setUp();
    const item = save();
    const change = op(() => items.update(user, item.id, { url: "https://notes.example/new" }));
    save("https://notes.example/wal");

    expect(() => undo.undo(user, change)).toThrow(
      expect.objectContaining({ code: "undo_conflict" }),
    );
  });

  it("doesn't fetch again when the user pasted the text", () => {
    const { items, save, enqueued } = setUp();
    const item = save();
    items.setContent(user, item.id, pastedText);
    enqueued.length = 0;

    items.update(user, item.id, { url: "https://notes.example/new" });

    expect(enqueued).toEqual([]);
    expect(items.get(item.id).fetchStatus).toBe("ok");
  });
});

describe("pasting the text", () => {
  it("stores and indexes it, makes an article and clears a limited fetch", async () => {
    const { items, save, fetchWith, store } = setUp();
    const item = save();
    await fetchWith(item.id, placeholder);
    expect(items.get(item.id).fetchStatus).toBe("limited");

    items.setContent(user, item.id, pastedText);

    const { item: saved, content } = items.getWithContent(item.id);
    expect(saved).toMatchObject({
      type: "article",
      fetchStatus: "ok",
      fetchedVia: "user",
      editedFields: ["content"],
    });
    expect(saved.fetchError).toBeUndefined();
    expect(content).toMatchObject({ contentMd: pastedText, wordCount: 120 });
    expect(store.chunks.listForItem(item.id).length).toBeGreaterThan(0);
    expect(items.list({ q: "keyboard" }).items.map((i) => i.id)).toEqual([item.id]);
  });

  it.each(["video", "post"] as const)("keeps the %s type", (type) => {
    const { items, save, store, now } = setUp();
    const item = save();
    store.items.setFetchState(item.id, { type, fetchStatus: "ok", updatedAt: now() });

    items.setContent(user, item.id, pastedText);

    expect(items.get(item.id).type).toBe(type);
  });

  it("keeps a short text as a link", () => {
    const { items, save } = setUp();
    const item = save();

    items.setContent(user, item.id, "Just a note");

    expect(items.get(item.id).type).toBe("link");
  });

  it("survives a later fetch, even of a limited page", async () => {
    const { items, save, fetchWith } = setUp();
    const item = save();
    items.setContent(user, item.id, pastedText);

    await fetchWith(item.id, placeholder);
    await fetchWith(item.id);

    expect(items.getWithContent(item.id)).toMatchObject({
      item: { type: "article", fetchStatus: "ok", fetchedVia: "user" },
      content: { contentMd: pastedText },
    });
  });

  it("is undone back to the previous text and fetch state", async () => {
    const { items, undo, op, save, fetchWith } = setUp();
    const item = save();
    await fetchWith(item.id, placeholder);
    const paste = op(() => items.setContent(user, item.id, pastedText));

    undo.undo(user, paste);

    const { item: back, content } = items.getWithContent(item.id);
    expect(back).toMatchObject({ fetchStatus: "limited", type: "link", editedFields: [] });
    expect(content).toBeUndefined();
  });

  it("puts the fetched article back when undone over it", async () => {
    const { items, undo, op, save, fetchWith } = setUp();
    const item = save();
    await fetchWith(item.id);
    const paste = op(() => items.setContent(user, item.id, "Replaced"));

    undo.undo(user, paste);

    expect(items.getWithContent(item.id).content?.contentMd).toBe(article.contentMd);
  });

  it("refuses empty text and needs the reorganize level", () => {
    const { items, save } = setUp();
    const item = save();

    expect(() => items.setContent(user, item.id, "   ")).toThrow(ValidationError);
    expect(() => items.setContent(keyActor("add"), item.id, "Text")).toThrow(ForbiddenError);
  });
});

describe("using the fetched value", () => {
  it("stops treating the fields as edited, drops pasted text and fetches again", () => {
    const { items, save, store, enqueued } = setUp();
    const item = save();
    items.update(user, item.id, { title: "Mine" });
    items.setContent(user, item.id, pastedText);
    enqueued.length = 0;

    items.resetFields(user, item.id, ["title", "content"]);

    const { item: reset, content } = items.getWithContent(item.id);
    expect(reset).toMatchObject({
      editedFields: [],
      titleSource: "extracted",
      fetchStatus: "pending",
    });
    expect(content).toBeUndefined();
    expect(enqueued.map((j) => j.payload)).toEqual([{ itemId: item.id }]);
    expect(store.activity.list().at(-1)).toMatchObject({
      action: "item.fields_reset",
      data: { fields: ["title", "content"] },
    });
  });

  it("does nothing for fields that weren't edited", () => {
    const { items, save, store, enqueued } = setUp();
    const item = save();
    enqueued.length = 0;
    const before = store.activity.list().length;

    items.resetFields(user, item.id, ["description"]);

    expect(store.activity.list()).toHaveLength(before);
    expect(enqueued).toEqual([]);
  });
});
