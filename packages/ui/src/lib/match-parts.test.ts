import { describe, expect, it } from "vitest";
import { matchParts } from "./match-parts.js";

describe("matchParts", () => {
  it("marks the query's characters in order, ignoring case and spaces", () => {
    expect(matchParts("Dark theme", "dth")).toEqual([
      { text: "D", match: true },
      { text: "ark ", match: false },
      { text: "th", match: true },
      { text: "eme", match: false },
    ]);
    expect(matchParts("Go to Inbox", "go in")).toEqual([
      { text: "Go", match: true },
      { text: " to ", match: false },
      { text: "In", match: true },
      { text: "box", match: false },
    ]);
  });

  it("marks nothing for an empty query or when the label only matched by keyword", () => {
    expect(matchParts("Inbox", "")).toEqual([{ text: "Inbox", match: false }]);
    expect(matchParts("Inbox", "zzz")).toEqual([{ text: "Inbox", match: false }]);
  });
});
