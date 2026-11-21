import { describe, expect, it } from "vitest";
import { parseIsoDuration } from "./parse-iso-duration.js";

describe("parseIsoDuration", () => {
  it.each([
    ["PT38M12S", 2292],
    ["PT1H2M3S", 3723],
    ["PT45S", 45],
    ["PT2H", 7200],
    ["P1DT1H", 90000],
    ["PT1.5S", 2],
    ["pt5m", 300],
  ])("reads %s as %i seconds", (value, expected) => {
    expect(parseIsoDuration(value)).toBe(expected);
  });

  it.each(["", "38:12", "PT", "P", "PT0S", "12", "PTxS", "P1Y"])(
    "gives nothing for %j",
    (value) => {
      expect(parseIsoDuration(value)).toBeUndefined();
    },
  );
});
