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
  return { store: createTestStore(db), item };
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
