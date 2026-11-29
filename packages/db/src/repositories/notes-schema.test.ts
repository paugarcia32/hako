import { describe, expect, it } from "vitest";
import { createTestStore } from "../testing/create-test-store.js";
import { createTestDb } from "../testing/index.js";

const at = new Date("2026-01-01T00:00:00.000Z");

function setUp() {
  const { db } = createTestDb();
  const store = createTestStore(db);
  db.$client
    .prepare(
      `INSERT INTO items (user_id, id, url, url_normalized, title, type, status, created_by, created_at, updated_at)
       VALUES ('user-owner@example.com', 'i1', 'https://a.com/1', 'https://a.com/1', 'Item', 'article', 'inbox', 'user', 0, 0)`,
    )
    .run();
  const addNote = (id: string, author: string, bodyMd = "A note") =>
    store.notes.insert({ id, itemId: "i1", author, bodyMd, createdAt: at, updatedAt: at });
  return { db, store, addNote };
}

describe("notes table", () => {
  it("allows one user note per item and many agent notes", () => {
    const { store, addNote } = setUp();
    addNote("n1", "user");
    addNote("n2", "apiKey:k1");
    addNote("n3", "apiKey:k1");

    expect(() => addNote("n4", "user")).toThrow();
    expect(store.notes.findUserNote("i1")?.id).toBe("n1");
    expect(store.notes.listForItem("i1").map((n) => n.authorKind)).toEqual([
      "user",
      "agent",
      "agent",
    ]);
  });

  it("counts the item's notes in item records", () => {
    const { store, addNote } = setUp();
    expect(store.items.findById("i1")?.noteCounts).toBeUndefined();
    addNote("n2", "apiKey:k1");
    addNote("n3", "apiKey:k2");

    expect(store.items.findById("i1")?.noteCounts).toEqual({ mine: false, agents: 2 });
    addNote("n1", "user");
    expect(store.items.findById("i1")?.noteCounts).toEqual({ mine: true, agents: 2 });
  });

  it("keeps note chunks when the content chunks are replaced", () => {
    const { store, addNote } = setUp();
    addNote("n1", "user");
    store.chunks.replaceForNote({ id: "n1", itemId: "i1" }, [{ text: "from the note" }]);
    store.chunks.replaceForItem("i1", [{ text: "from the page" }]);
    store.chunks.replaceForItem("i1", []);

    expect(store.chunks.listForNote("n1").map((c) => c.text)).toEqual(["from the note"]);
    expect(store.chunks.listForItem("i1")).toEqual([]);
  });

  it("finds an item by its note and labels the snippet with the author", () => {
    const { store, addNote } = setUp();
    store.notes.insert({
      id: "n2",
      itemId: "i1",
      author: "apiKey:k1",
      authorName: "Research agent",
      bodyMd: "summary about lighthouses",
      createdAt: at,
      updatedAt: at,
    });
    addNote("n1", "user", "remember the keyboards");
    store.chunks.replaceForNote({ id: "n1", itemId: "i1" }, [{ text: "remember the keyboards" }]);
    store.chunks.replaceForNote({ id: "n2", itemId: "i1" }, [
      { text: "summary about lighthouses" },
    ]);
    const search = (words: string) =>
      store.search.searchItemIds({
        text: { terms: [words], phrases: [] },
        filters: [],
        groupBy: "none",
        offset: 0,
        limit: 10,
      });

    expect(search("keyboards")).toEqual(["i1"]);
    expect(
      store.search.snippets(["i1"], { terms: ["keyboards"], phrases: [] }).get("i1")?.[0]?.note,
    ).toEqual({ author: "user" });
    expect(
      store.search.snippets(["i1"], { terms: ["lighthouses"], phrases: [] }).get("i1")?.[0]?.note,
    ).toEqual({ author: "agent", authorName: "Research agent" });
  });

  it("removes notes and their chunks with the item, and chunks with their note", () => {
    const { db, store, addNote } = setUp();
    addNote("n1", "user");
    addNote("n2", "apiKey:k1");
    store.chunks.replaceForNote({ id: "n1", itemId: "i1" }, [{ text: "one" }]);
    store.chunks.replaceForNote({ id: "n2", itemId: "i1" }, [{ text: "two" }]);

    store.notes.delete("n2");
    expect(store.chunks.listForNote("n2")).toEqual([]);
    db.$client.exec("DELETE FROM items");

    expect(store.notes.listForItem("i1")).toEqual([]);
    expect(db.$client.prepare("SELECT count(*) AS n FROM chunks").get()).toEqual({ n: 0 });
    expect(db.$client.prepare("SELECT count(*) AS n FROM chunks_fts").get()).toEqual({ n: 0 });
  });
});
