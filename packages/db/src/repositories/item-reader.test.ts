import { describe, expect, it } from "vitest";
import { createTestStore } from "../testing/create-test-store.js";
import { createTestDb } from "../testing/index.js";

const at = new Date("2026-01-01T00:00:00.000Z");

function setUp() {
  const { db } = createTestDb();
  const store = createTestStore(db);
  const insert = db.$client.prepare(
    `INSERT INTO items (user_id, id, url, url_normalized, title, type, status, created_by, created_at, updated_at)
     VALUES ('user-owner@example.com', ?, ?, ?, 'Item', 'article', 'inbox', 'user', 0, 0)`,
  );
  insert.run("i1", "https://a.com/1", "https://a.com/1");
  insert.run("i2", "https://a.com/2", "https://a.com/2");
  return { store };
}

describe("item records", () => {
  it("carry the word count of the items that have text", () => {
    const { store } = setUp();
    store.itemContent.upsert({
      itemId: "i1",
      contentMd: "three short words",
      wordCount: 3,
      extractedAt: at,
    });

    const records = store.items.findByIds(["i1", "i2"]);

    expect(records.find((r) => r.id === "i1")?.wordCount).toBe(3);
    expect(records.find((r) => r.id === "i2")).not.toHaveProperty("wordCount");
  });
});
