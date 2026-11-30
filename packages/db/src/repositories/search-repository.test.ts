import { describe, expect, it } from "vitest";
import { createTestStore } from "../testing/create-test-store.js";
import { createTestDb } from "../testing/index.js";

function setUp() {
  const { db } = createTestDb();
  const sql = db.$client;
  const item = (id: string, title: string, text?: string) => {
    sql
      .prepare(
        `INSERT INTO items (user_id, id, url, url_normalized, title, type, status, created_by, created_at, updated_at)
         VALUES ('user-owner@example.com', ?, ?, ?, ?, 'article', 'inbox', 'user', 0, 0)`,
      )
      .run(id, `https://e.com/${id}`, `https://e.com/${id}`, title);
    if (text)
      sql.prepare("INSERT INTO chunks (item_id, position, text) VALUES (?, 0, ?)").run(id, text);
  };
  return { db, store: createTestStore(db), item };
}

const search = (store: ReturnType<typeof setUp>["store"], terms: string[]) =>
  store.search.searchItemIds({
    text: { terms, phrases: [] },
    filters: [],
    groupBy: "none",
    offset: 0,
    limit: 10,
  });

describe("searchItemIds", () => {
  it("needs every word, each in the item's fields or in its text", () => {
    const { store, item } = setUp();
    item("both", "Alpha notes", "about beta");
    item("only-second-in-text", "Other", "beta only");
    item("only-first", "Alpha only");

    expect(search(store, ["alpha", "beta"])).toEqual(["both"]);
  });

  it("ranks an item with more of the words in its title first", () => {
    const { store, item } = setUp();
    item("one", "Alpha", "beta");
    item("two", "Alpha beta");

    expect(search(store, ["alpha", "beta"])).toEqual(["two", "one"]);
  });
});

function related(store: ReturnType<typeof setUp>["store"], itemId: string, terms: string[]) {
  const weighted = terms.map((term) => ({ term, weight: 1 }));
  return store.search.relatedItemIds({ itemId, terms: weighted, minTerms: 2, limit: 5 });
}

function tag(sql: ReturnType<typeof createTestDb>["db"]["$client"], itemId: string, name: string) {
  sql
    .prepare(
      `INSERT INTO tags (id, user_id, name, name_key, created_by, status, created_at, updated_at)
       VALUES (?, 'user-owner@example.com', ?, ?, 'user', 'confirmed', 0, 0) ON CONFLICT DO NOTHING`,
    )
    .run(`tag-${name}`, name, name);
  sql
    .prepare("INSERT INTO item_tags (item_id, tag_id, created_at) VALUES (?, ?, 0)")
    .run(itemId, `tag-${name}`);
}

describe("relatedItemIds", () => {
  it("finds items sharing enough of the terms, more shared terms first, never the item itself", () => {
    const { store, item } = setUp();
    item("source", "Zeppelin airships", "hydrogen helium zeppelin");
    item("three", "Airships", "zeppelin hydrogen");
    item("two", "Notes", "zeppelin helium");
    item("one", "Zeppelin band");

    expect(related(store, "source", ["zeppelin", "airships", "hydrogen", "helium"])).toEqual([
      "three",
      "two",
    ]);
  });

  it("ranks an item sharing a tag above one with the same words only", () => {
    const { db, store, item } = setUp();
    item("source", "Zeppelin", "hydrogen");
    item("plain", "Zeppelin", "hydrogen");
    item("tagged", "Zeppelin", "hydrogen");
    tag(db.$client, "source", "aviation");
    tag(db.$client, "tagged", "aviation");

    expect(related(store, "source", ["zeppelin", "hydrogen"])).toEqual(["tagged", "plain"]);
  });

  it("fills up with items sharing tags, most shared tags first", () => {
    const { db, store, item } = setUp();
    item("source", "Untitled");
    item("one-tag", "Other");
    item("two-tags", "Another");
    item("unrelated", "Nothing");
    for (const name of ["a", "b"]) tag(db.$client, "source", name);
    tag(db.$client, "one-tag", "a");
    for (const name of ["a", "b"]) tag(db.$client, "two-tags", name);

    expect(related(store, "source", [])).toEqual(["two-tags", "one-tag"]);
  });

  it("never returns another library's items", () => {
    const { db, store, item } = setUp();
    item("source", "Zeppelin", "hydrogen");
    const other = createTestStore(db, "other@example.com");
    db.$client
      .prepare(
        `INSERT INTO items (user_id, id, url, url_normalized, title, type, status, created_by, created_at, updated_at)
         VALUES ('user-other@example.com', 'theirs', 'https://e.com/t', 'https://e.com/t', 'Zeppelin hydrogen', 'article', 'inbox', 'user', 0, 0)`,
      )
      .run();

    expect(related(store, "source", ["zeppelin", "hydrogen"])).toEqual([]);
    expect(related(other, "theirs", ["zeppelin", "hydrogen"])).toEqual([]);
  });
});

describe("documentCount and termDocuments", () => {
  it("counts the chunks and items each word is in, up to a cap", () => {
    const { store, item } = setUp();
    item("a", "Zeppelin", "zeppelin hydrogen");
    item("b", "Other", "hydrogen");
    item("c", "Hydrogen");

    const counts = store.search.termDocuments(["zeppelin", "hydrogen", "missing"], 10);
    const capped = store.search.termDocuments(["hydrogen"], 1);

    expect(store.search.documentCount()).toBe(5);
    expect(Object.fromEntries(counts)).toEqual({ zeppelin: 2, hydrogen: 3, missing: 0 });
    expect(capped.get("hydrogen")).toBeLessThanOrEqual(4);
    expect(capped.get("hydrogen")).toBeGreaterThan(1);
  });

  it("takes a cap that isn't a whole number, as a share of the library gives", () => {
    const { store, item } = setUp();
    item("a", "Zeppelin");

    expect(store.search.termDocuments(["zeppelin"], 2.5).get("zeppelin")).toBe(1);
  });
});
