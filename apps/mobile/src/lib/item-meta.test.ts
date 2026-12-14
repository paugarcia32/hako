import { describe, expect, it } from "vitest";
import { itemMetaLine, sourceInitial } from "./item-meta.js";

describe("itemMetaLine", () => {
  it("shows the site and the reading time of an article", () => {
    expect(
      itemMetaLine({ type: "article", url: "https://www.nngroup.com/a", wordCount: 2760 }),
    ).toBe("nngroup.com · 12 min read");
  });

  it("shows a video's length", () => {
    expect(
      itemMetaLine({ type: "video", url: "https://youtube.com/watch?v=1", durationSeconds: 2530 }),
    ).toBe("youtube.com · 42:10");
  });

  it("prefers the site name and falls back to the type", () => {
    expect(itemMetaLine({ type: "link", url: "https://grafana.com/x", siteName: "Grafana" })).toBe(
      "Grafana · Link",
    );
    expect(itemMetaLine({ type: "file" })).toBe("File");
  });
});

describe("sourceInitial", () => {
  it("is the first letter of the source", () => {
    expect(sourceInitial({ type: "link", url: "https://sqlite.org" })).toBe("S");
    expect(sourceInitial({ type: "file" })).toBe("·");
  });
});
