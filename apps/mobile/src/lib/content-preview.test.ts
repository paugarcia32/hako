import { describe, expect, it } from "vitest";
import { contentPreview } from "./content-preview.js";

describe("contentPreview", () => {
  it("keeps paragraphs as plain text and skips headings, images and code", () => {
    const markdown = [
      "# Title",
      "Good tools **disappear** while you use them.\nYou notice [the work](https://x.test).",
      "![cover](https://x.test/a.png)",
      "```js\nconst a = 1;\n```",
      "- quiet defaults\n- honest status",
    ].join("\n\n");
    expect(contentPreview(markdown)).toEqual([
      "Good tools disappear while you use them. You notice the work.",
      "• quiet defaults • honest status",
    ]);
  });

  it("stops after the paragraphs it was asked for", () => {
    expect(contentPreview("a\n\nb\n\nc", 2)).toEqual(["a", "b"]);
    expect(contentPreview(undefined)).toEqual([]);
  });
});
