import { describe, expect, it } from "vitest";
import { dropIndex, shiftFor } from "./drag-reorder.js";

const midpoints = [18, 54, 90, 126];

describe("dropIndex", () => {
  it("stays in place until the centre passes a neighbour's midpoint", () => {
    expect(dropIndex(midpoints, 1, 60)).toBe(1);
    expect(dropIndex(midpoints, 1, 91)).toBe(2);
  });

  it("moves to the top or the bottom", () => {
    expect(dropIndex(midpoints, 2, 10)).toBe(0);
    expect(dropIndex(midpoints, 0, 200)).toBe(3);
  });
});

describe("shiftFor", () => {
  it("slides the rows between the old and new slot towards the gap", () => {
    expect([0, 1, 2, 3].map((index) => shiftFor(index, 1, 3))).toEqual([0, 0, -1, -1]);
    expect([0, 1, 2, 3].map((index) => shiftFor(index, 3, 1))).toEqual([0, 1, 1, 0]);
  });
});
