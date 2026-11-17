import { describe, expect, it } from "vitest";
import { ItemListQuery } from "./item-list-query.js";

describe("ItemListQuery", () => {
  it("coerces the limit from the query string", () => {
    expect(ItemListQuery.parse({ status: "read", limit: "20" })).toEqual({
      status: "read",
      limit: 20,
    });
  });

  it.each([[{ limit: "0" }], [{ limit: "101" }], [{ limit: "abc" }], [{ status: "x" }]])(
    "rejects %j",
    (input) => {
      expect(ItemListQuery.safeParse(input).success).toBe(false);
    },
  );
});
