import { chunkerVersion } from "@hako/extractors";
import { describe, expect, it } from "vitest";
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from "../errors.js";
import { createItemService } from "../items/item-service.js";
import { trackOperations } from "../operations/operation-tracking.js";
import { enqueueStaleIndexes } from "../search/enqueue-stale-indexes.js";
import { createIndexItemHandler } from "../search/index-item-handler.js";
import { createTestRuntime, keyActor, testJobContext, user } from "../testing/index.js";
import { createTrashService } from "../trash/trash-service.js";
import { createUndoService } from "../undo/undo-service.js";
import { createNoteService } from "./note-service.js";

function setUp() {
  const runtime = createTestRuntime();
  const items = createItemService(runtime);
  const notes = createNoteService(runtime);
  const undo = createUndoService(runtime);
  const trash = createTrashService(runtime);
  function op(work: () => unknown): string {
    const last = trackOperations(work).operations.at(-1);
    if (!last) throw new Error("The mutation created no operation");
    return last.id;
  }
  const save = (url = "https://notes.example/wal") => items.create(user, { url }).item;
  const search = (q: string) => items.list({ q });
  return { ...runtime, items, notes, undo, trash, op, save, search };
}

const agent = keyActor("add");

describe("the user's note", () => {
  it("creates, updates and clears it", () => {
    const { notes, save } = setUp();
    const item = save();

    expect(notes.setMine(user, item.id, "  First thoughts  ").mine?.bodyMd).toBe("First thoughts");
    expect(notes.setMine(user, item.id, "Second thoughts").mine?.bodyMd).toBe("Second thoughts");
    expect(notes.setMine(user, item.id, "   ").mine).toBeUndefined();
  });

  it("records nothing when the text doesn't change", () => {
    const { notes, save } = setUp();
    const item = save();
    notes.setMine(user, item.id, "Same");

    const other = save("https://b.example");

    expect(trackOperations(() => notes.setMine(user, item.id, " Same ")).operations).toEqual([]);
    expect(trackOperations(() => notes.setMine(user, other.id, "")).operations).toEqual([]);
  });

  it("can only be written by the user", () => {
    const { notes, save } = setUp();
    const item = save();

    expect(() => notes.setMine(keyActor("reorganize"), item.id, "Mine")).toThrow(ForbiddenError);
  });

  it("is undone back to the previous text, or to no note", () => {
    const { notes, undo, op, save } = setUp();
    const item = save();
    const created = op(() => notes.setMine(user, item.id, "First"));
    const edited = op(() => notes.setMine(user, item.id, "Second"));

    undo.undo(user, edited);
    expect(notes.list(item.id).mine?.bodyMd).toBe("First");
    undo.undo(user, created);
    expect(notes.list(item.id).mine).toBeUndefined();
  });

  it("doesn't undo over a newer text", () => {
    const { notes, undo, op, save } = setUp();
    const item = save();
    const first = op(() => notes.setMine(user, item.id, "First"));
    notes.setMine(user, item.id, "Newer");

    expect(() => undo.undo(user, first)).toThrow(ConflictError);
  });

  it("brings a deleted note back with undo, findable again", () => {
    const { notes, undo, op, save, search } = setUp();
    const item = save();
    notes.setMine(user, item.id, "lighthouse keepers");
    const cleared = op(() => notes.setMine(user, item.id, ""));
    expect(search("lighthouse").items).toEqual([]);

    undo.undo(user, cleared);

    expect(notes.list(item.id).mine?.bodyMd).toBe("lighthouse keepers");
    expect(search("lighthouse").items.map((i) => i.id)).toEqual([item.id]);
  });

  it("throws NotFoundError for an unknown or trashed item", () => {
    const { notes, trash, save } = setUp();
    const item = save();
    trash.trashOne(user, item.id);

    expect(() => notes.setMine(user, "nope", "x")).toThrow(NotFoundError);
    expect(() => notes.setMine(user, item.id, "x")).toThrow(NotFoundError);
    expect(() => notes.list(item.id)).toThrow(NotFoundError);
  });
});

describe("agent notes", () => {
  it("are added by API keys with the add level, with the key's name", () => {
    const { notes, save } = setUp();
    const item = save();
    notes.addAgentNote(agent, item.id, "First summary");
    notes.addAgentNote(agent, item.id, "Second summary");

    const { agents, mine } = notes.list(item.id);
    expect(mine).toBeUndefined();
    expect(agents.map((n) => [n.bodyMd, n.authorKind, n.authorName])).toEqual([
      ["Second summary", "agent", "add key"],
      ["First summary", "agent", "add key"],
    ]);
  });

  it("need at least the add level and an API key", () => {
    const { notes, save } = setUp();
    const item = save();

    expect(() => notes.addAgentNote(keyActor("read"), item.id, "x")).toThrow(ForbiddenError);
    expect(() => notes.addAgentNote(user, item.id, "x")).toThrow(ForbiddenError);
  });

  it("are deleted by the user only, and undo recreates them as they were", () => {
    const { notes, undo, op, save, search } = setUp();
    const item = save();
    const note = notes.addAgentNote(agent, item.id, "summary about lighthouses");

    expect(() => notes.deleteAgentNote(agent, item.id, note.id)).toThrow(ForbiddenError);
    const deleted = op(() => notes.deleteAgentNote(user, item.id, note.id));
    expect(notes.list(item.id).agents).toEqual([]);
    undo.undo(user, deleted);

    expect(notes.list(item.id).agents).toEqual([note]);
    expect(search("lighthouses").items.map((i) => i.id)).toEqual([item.id]);
  });

  it("refuses to delete the user's note or a note of another item", () => {
    const { notes, save } = setUp();
    const item = save();
    const other = save("https://b.example");
    notes.setMine(user, item.id, "Mine");
    const mine = notes.list(item.id).mine;
    const note = notes.addAgentNote(agent, other.id, "Elsewhere");

    expect(() => notes.deleteAgentNote(user, item.id, mine?.id ?? "")).toThrow(ValidationError);
    expect(() => notes.deleteAgentNote(user, item.id, note.id)).toThrow(NotFoundError);
  });
});

describe("notes when saving", () => {
  it("becomes the user's note when the user saves", () => {
    const { items, notes } = setUp();
    const saved = items.create(user, { url: "https://a.example", note: "Read later" });

    expect(saved.created).toBe(true);
    expect(saved.item.noteCounts).toEqual({ mine: true, agents: 0 });
    expect(notes.list(saved.item.id).mine?.bodyMd).toBe("Read later");
  });

  it("becomes an agent note when an API key saves", () => {
    const { items, notes } = setUp();
    const saved = items.create(agent, {
      url: "https://a.example",
      note: "Found while researching",
    });

    expect(notes.list(saved.item.id).agents.map((n) => n.bodyMd)).toEqual([
      "Found while researching",
    ]);
  });

  it("is added after the user's note when the URL was already saved", () => {
    const { items, notes } = setUp();
    const first = items.create(user, { url: "https://a.example", note: "One" });
    const again = items.create(user, { url: "https://a.example/", note: "Two" });

    expect(again.created).toBe(false);
    expect(notes.list(first.item.id).mine?.bodyMd).toBe("One\n\nTwo");
  });

  it("goes away with the item when the save is undone", () => {
    const { items, undo, op, store } = setUp();
    const saved = op(() => items.create(user, { url: "https://a.example", note: "Read later" }));

    undo.undo(user, saved);

    expect(store.items.findByNormalizedUrl("https://a.example/")).toBeUndefined();
  });
});

describe("searching notes", () => {
  it("finds items by their notes, with labelled snippets", () => {
    const { notes, save, search } = setUp();
    const item = save();
    notes.setMine(user, item.id, "remember the ergonomic keyboards");
    notes.addAgentNote(agent, save("https://b.example").id, "summary of ergonomic chairs");

    const page = search("ergonomic");

    expect(page.items).toHaveLength(2);
    expect(page.snippets?.get(item.id)?.[0]?.note).toEqual({ author: "user" });
    expect(page.snippets?.get(item.id)?.[0]?.paragraph).toBeUndefined();
  });

  it("keeps note chunks when the item's text is pasted or reindexed", async () => {
    const { items, notes, save, search, store } = setUp();
    const item = save();
    notes.setMine(user, item.id, "lighthouse keepers");
    items.setContent(user, item.id, "Some pasted article text");
    await createIndexItemHandler({ store }).run({ itemId: item.id }, testJobContext().ctx);

    expect(search("lighthouse").items.map((i) => i.id)).toEqual([item.id]);
  });

  it("reindexes notes chunked by an older chunker at startup", () => {
    const { notes, save, store, enqueue, enqueued } = setUp();
    const item = save();
    notes.setMine(user, item.id, "A note");
    const note = notes.list(item.id).mine;
    store.notes.setIndexVersion(note?.id ?? "", chunkerVersion - 1);
    enqueued.length = 0;

    expect(enqueueStaleIndexes({ store, enqueue })).toBe(1);
  });
});
