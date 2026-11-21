import { describe, expect, it } from "vitest";
import { linkTimestamps, secondsOfTimestampLink } from "./note-timestamps.js";

describe("linkTimestamps", () => {
  it.each([
    ["see 12:40.", "see [12:40](#t=760)."],
    ["at 1:02:03 he says", "at [1:02:03](#t=3723) he says"],
    ["0:05 and 10:00", "[0:05](#t=5) and [10:00](#t=600)"],
  ])("links the times in %j", (text, expected) => {
    expect(linkTimestamps(text)).toBe(expected);
  });

  it.each([
    ["seconds out of range", "at 12:75"],
    ["minutes out of range with hours", "at 1:75:03"],
    ["a ratio inside a word", "ids a12:40b"],
    ["a longer number", "build 123:456"],
    ["a time already in a link", "[12:40](https://example.com)"],
  ])("leaves %s alone", (_, text) => {
    expect(linkTimestamps(text)).toBe(text);
  });
});

describe("secondsOfTimestampLink", () => {
  it("reads the seconds of a timestamp link", () => {
    expect(secondsOfTimestampLink("#t=760")).toBe(760);
  });

  it("ignores other links", () => {
    expect(secondsOfTimestampLink("https://example.com")).toBeUndefined();
    expect(secondsOfTimestampLink("#t=abc")).toBeUndefined();
    expect(secondsOfTimestampLink(undefined)).toBeUndefined();
  });
});
