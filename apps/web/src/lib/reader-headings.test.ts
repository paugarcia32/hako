import { describe, expect, it } from "vitest";
import { currentHeading, headingIds } from "./reader-headings.js";

describe("headingIds", () => {
  it("slugs headings and numbers repeats", () => {
    expect(headingIds(["Zero-downtime upgrades", "Setup", "Setup", "¿Por qué?", "!!!"])).toEqual([
      "zero-downtime-upgrades",
      "setup",
      "setup-2",
      "por-que",
      "section",
    ]);
  });
});

describe("currentHeading", () => {
  it("is the last heading at or above the line", () => {
    expect(currentHeading([300, 900], 140)).toBe(0);
    expect(currentHeading([-500, 120, 600], 140)).toBe(1);
    expect(currentHeading([-900, -400, 140], 140)).toBe(2);
  });

  it("is the last heading once the page can't scroll further", () => {
    expect(currentHeading([-900, 300, 500, 700], 140, true)).toBe(3);
    expect(currentHeading([-900, 300, 500, 700], 140, false)).toBe(0);
  });
});
