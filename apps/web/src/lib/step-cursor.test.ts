import { describe, expect, it } from "vitest";
import { stepCursor } from "./step-cursor.js";

describe("stepCursor", () => {
  it("starts on the first row whichever way it moves", () => {
    expect(stepCursor(-1, 1, 5)).toBe(0);
    expect(stepCursor(-1, -1, 5)).toBe(0);
  });

  it("moves one row and stops at both ends", () => {
    expect(stepCursor(2, 1, 5)).toBe(3);
    expect(stepCursor(2, -1, 5)).toBe(1);
    expect(stepCursor(4, 1, 5)).toBe(4);
    expect(stepCursor(0, -1, 5)).toBe(0);
  });
});
