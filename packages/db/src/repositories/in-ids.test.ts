import { describe, expect, it } from "vitest";
import { createTestStore } from "../testing/create-test-store.js";
import { createTestDb } from "../testing/index.js";
import { inBatches } from "./in-ids.js";

const at = new Date("2026-01-01T00:00:00.000Z");
const overVariableLimit = 40_000;

function setUp() {
  const { db } = createTestDb();
  const store = createTestStore(db);
  db.$client
    .prepare(
      `WITH RECURSIVE n(i) AS (SELECT 0 UNION ALL SELECT i + 1 FROM n WHERE i < ? - 1)
       INSERT INTO items (user_id, id, url, url_normalized, title, type, status, created_by, created_at, updated_at)
       SELECT 'user-owner@example.com', 'item-' || i, 'https://e.com/' || i, 'https://e.com/' || i, 'x', 'link', 'inbox', 'user', 0, 0
       FROM n`,
    )
    .run(overVariableLimit);
  const ids = Array.from({ length: overVariableLimit }, (_, i) => `item-${i}`);
  return { store, ids };
}

describe("unbounded id lists", () => {
  it("links a tag to more items than SQLite takes variables in one statement", () => {
    const { store, ids } = setUp();
    store.tags.insert({
      id: "t",
      name: "big",
      createdBy: "user",
      status: "confirmed",
      createdAt: at,
      updatedAt: at,
    });

    store.tags.addLinks("t", ids, at);
    expect(store.tags.listItemIds("t")).toHaveLength(overVariableLimit);

    store.tags.removeLinks("t", ids);
    expect(store.tags.listItemIds("t")).toHaveLength(0);
  });

  it("trashes and restores more items than SQLite takes variables in one statement", () => {
    const { store, ids } = setUp();
    store.operations.insert({ id: "op", actor: "user", label: "Deleted", createdAt: at }, 0);
    store.trash.insertDeletion({ id: "d", kind: "items", operationId: "op", createdAt: at });

    expect(store.trash.trash(ids, "d", at)).toHaveLength(overVariableLimit);
    store.trash.restore(ids);

    expect(store.trash.findItems(ids)).toHaveLength(0);
  });
});

describe("inBatches", () => {
  it("splits rows into batches of the given size, keeping the order", () => {
    expect(inBatches([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(inBatches([], 2)).toEqual([]);
  });
});
