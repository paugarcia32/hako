import { describe, expect, it } from "vitest";
import { formatReadingTime, readingMinutes } from "./reading-time.js";

describe("readingMinutes", () => {
  it.each([
    [230, 1],
    [6440, 28],
    [10, 1],
    [345, 2],
  ])("reads %i words in %i minutes", (words, minutes) => {
    expect(readingMinutes(words)).toBe(minutes);
  });

  it("is undefined without words", () => {
    expect(readingMinutes(undefined)).toBeUndefined();
    expect(readingMinutes(0)).toBeUndefined();
  });
});

describe("formatReadingTime", () => {
  it("writes the minutes as a label", () => {
    expect(formatReadingTime(6440)).toBe("28 min read");
  });

  it("is undefined without words", () => {
    expect(formatReadingTime(undefined)).toBeUndefined();
  });
});
