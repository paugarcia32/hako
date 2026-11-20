import { describe, expect, it } from "vitest";
import { NotFoundError } from "./app-error.js";
import { notFound } from "./not-found.js";

describe("notFound", () => {
  it("builds the code, default message and id from the resource", () => {
    const err = notFound("feed_entry", "entry-1");

    expect(err).toBeInstanceOf(NotFoundError);
    expect(err.code).toBe("feed_entry_not_found");
    expect(err.message).toBe("Feed entry not found");
    expect(err.details).toEqual({ id: "entry-1" });
  });

  it("accepts a message for the cases that need more context", () => {
    const err = notFound("item", "item-1", { message: "Item not found in the trash" });

    expect(err.code).toBe("item_not_found");
    expect(err.message).toBe("Item not found in the trash");
  });

  it("keeps the cause", () => {
    const cause = new Error("lookup failed");

    expect(notFound("api_key", "key-1", { cause }).cause).toBe(cause);
  });
});
