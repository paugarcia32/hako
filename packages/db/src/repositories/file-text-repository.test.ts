import { describe, expect, it } from "vitest";
import { createTestStore } from "../testing/create-test-store.js";
import { createTestDb } from "../testing/index.js";

function setUp() {
  const { db } = createTestDb();
  const store = createTestStore(db);
  db.$client.exec(
    `INSERT INTO assets (user_id, id, kind, source, mime_type, bytes, sha256, created_at, file_kind, page_count)
     VALUES ('user-owner@example.com', 'a1', 'file', 'user', 'application/pdf', 1, 'x', 0, 'pdf', 700)`,
  );
  return store;
}

describe("fileText.upsertPages", () => {
  it("adds new pages and replaces the ones it already has, however many there are", () => {
    const store = setUp();
    store.fileText.replaceForAsset("a1", [
      { page: 1, source: "text_layer", text: "old one" },
      { page: 2, source: "text_layer", text: "kept" },
    ]);
    const ocr = Array.from({ length: 700 }, (_, i) => ({
      page: i === 0 ? 1 : i + 2,
      source: "ocr" as const,
      text: `page ${i}`,
    }));

    store.fileText.upsertPages("a1", ocr);

    const pages = store.fileText.listForAsset("a1");
    expect(pages).toHaveLength(701);
    expect(pages[0]).toEqual({ page: 1, source: "ocr", text: "page 0" });
    expect(pages[1]).toEqual({ page: 2, source: "text_layer", text: "kept" });
  });
});
