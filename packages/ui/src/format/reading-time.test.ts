import { describe, expect, it } from "vitest";
import { formatReadingTime, itemReadingTime, readingMinutes } from "./reading-time.js";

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

describe("itemReadingTime", () => {
  it("labels articles and other items with text", () => {
    expect(itemReadingTime({ type: "article", wordCount: 6440 })).toBe("28 min read");
    expect(itemReadingTime({ type: "post", wordCount: 40 })).toBe("1 min read");
  });

  it("is undefined for videos and for items without text", () => {
    expect(itemReadingTime({ type: "video", wordCount: 6440 })).toBeUndefined();
    expect(itemReadingTime({ type: "file" })).toBeUndefined();
  });
});
