import type { SearchSnippet } from "@hako/schemas";
import { describe, expect, it } from "vitest";
import { passageTarget } from "./passage-target.js";

const base: SearchSnippet = { text: "  some passage  ", matches: [] };

describe("passageTarget", () => {
  it("targets the second for a timed passage", () => {
    expect(passageTarget({ ...base, time: 1122.6 })).toEqual({ at: 1122 });
  });

  it("targets the trimmed text for a text passage", () => {
    expect(passageTarget(base)).toEqual({ find: "some passage" });
  });

  it("cuts long text to 200 characters", () => {
    expect(passageTarget({ ...base, text: "a".repeat(500) }).find).toHaveLength(200);
  });

  it("has no target for a note", () => {
    expect(passageTarget({ ...base, note: { author: "user" } })).toEqual({});
  });
});
