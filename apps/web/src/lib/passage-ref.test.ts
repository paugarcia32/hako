import type { SearchSnippet } from "@hako/schemas";
import { describe, expect, it } from "vitest";
import { passageRef } from "./passage-ref.js";

const base: SearchSnippet = { text: "x", matches: [] };

describe("passageRef", () => {
  it.each([
    [{ paragraph: 6 }, "article", "¶ 6"],
    [{ page: 7 }, "pdf", "p. 7"],
    [{ time: 1122 }, "video", "18:42"],
    [{ time: 3723 }, "video", "1:02:03"],
    [{}, "post", "Post"],
    [{}, "article", "Text"],
    [{ note: { author: "user" as const } }, "article", "Note"],
  ])("labels %j on a %s as %s", (extra, type, label) => {
    expect(passageRef({ ...base, ...extra } as SearchSnippet, type)).toBe(label);
  });
});
