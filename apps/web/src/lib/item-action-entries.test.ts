import { describe, expect, it } from "vitest";
import { itemActionEntries } from "./item-action-entries.js";

const ids = (status: Parameters<typeof itemActionEntries>[0]) =>
  itemActionEntries(status).map((entry) => entry.id);

describe("itemActionEntries", () => {
  it("offers mark read and archive for an inbox item", () => {
    expect(ids("inbox")).toEqual(["read", "archive", "move", "tag", "delete"]);
  });

  it("offers archive but not mark read for a read item", () => {
    expect(ids("read")).toEqual(["archive", "move", "tag", "delete"]);
  });

  it("offers unarchive for an archived item", () => {
    expect(ids("archived")).toEqual(["unarchive", "move", "tag", "delete"]);
  });
});
