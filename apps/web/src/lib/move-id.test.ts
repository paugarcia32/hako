import { describe, expect, it } from "vitest";
import { moveId } from "./move-id.js";

describe("moveId", () => {
  it.each([
    ["c", 0, ["c", "a", "b"]],
    ["a", 2, ["b", "c", "a"]],
    ["b", 1, ["a", "b", "c"]],
    ["x", 0, ["a", "b", "c"]],
    ["a", 5, ["a", "b", "c"]],
  ])("moves %s to %i", (id, to, expected) => {
    expect(moveId(["a", "b", "c"], id, to)).toEqual(expected);
  });
});
