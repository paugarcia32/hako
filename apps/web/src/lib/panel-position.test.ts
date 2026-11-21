import { describe, expect, it } from "vitest";
import { panelPosition } from "./panel-position.js";

const ids = ["a", "b", "c"];

describe("panelPosition", () => {
  it("has both neighbours in the middle of the list", () => {
    expect(panelPosition(ids, "b")).toEqual({
      index: 1,
      total: 3,
      previousId: "a",
      nextId: "c",
    });
  });

  it("has no previous item at the start", () => {
    expect(panelPosition(ids, "a")).toEqual({ index: 0, total: 3, nextId: "b" });
  });

  it("has no next item at the end", () => {
    expect(panelPosition(ids, "c")).toEqual({ index: 2, total: 3, previousId: "b" });
  });

  it("has no neighbours when the item is not in the list", () => {
    expect(panelPosition(ids, "z")).toEqual({ index: -1, total: 3 });
  });
});
