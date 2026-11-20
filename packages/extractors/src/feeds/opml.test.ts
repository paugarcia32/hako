import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildOpml, parseOpml } from "./opml.js";

const fixture = (name: string) =>
  readFileSync(new URL(`./__fixtures__/${name}`, import.meta.url), "utf8");

describe("parseOpml", () => {
  it("flattens nested folders and ignores outlines without a feed", () => {
    expect(parseOpml(fixture("subscriptions.opml"))).toEqual([
      {
        url: "https://blog.example.com/feed.xml",
        title: "Example Blog",
        siteUrl: "https://blog.example.com/",
      },
      { url: "https://atom.example.com/feed.xml", title: "Atom Example" },
      { url: "https://deep.example.com/rss", title: "Deep" },
    ]);
  });

  it("refuses a file that is not OPML", () => {
    expect(() => parseOpml("not xml at all")).toThrow(
      expect.objectContaining({ code: "invalid_opml" }),
    );
  });
});

describe("buildOpml", () => {
  it("round trips through parseOpml", () => {
    const feeds = [
      { url: "https://a.example/feed", title: "A & B", siteUrl: "https://a.example/" },
      { url: "https://b.example/rss" },
    ];

    const xml = buildOpml(feeds, new Date("2026-11-20T10:00:00Z"));

    expect(xml).toContain("<opml");
    expect(parseOpml(xml)).toEqual([
      feeds[0],
      { url: "https://b.example/rss", title: "https://b.example/rss" },
    ]);
  });
});
