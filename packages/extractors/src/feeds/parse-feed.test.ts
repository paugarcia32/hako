import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseFeed } from "./parse-feed.js";

const fixture = (name: string) =>
  readFileSync(new URL(`./__fixtures__/${name}`, import.meta.url), "utf8");

describe("parseFeed", () => {
  it("reads an RSS 2.0 feed", () => {
    const feed = parseFeed(
      fixture("rss2.xml"),
      "application/rss+xml",
      "https://blog.example.com/feed.xml",
    );

    expect(feed).toMatchObject({
      kind: "rss",
      title: "Example Blog",
      siteUrl: "https://blog.example.com/",
      description: "Notes about things",
      faviconUrl: "https://blog.example.com/icon.png",
    });
    expect(feed.entries[0]).toEqual({
      guid: "post-2",
      url: "https://blog.example.com/posts/second",
      title: "Second post",
      author: "Ana",
      summary: "Hello world & friends.",
      imageUrl: "https://blog.example.com/img/second.jpg",
      publishedAt: new Date("2026-11-17T09:00:00Z"),
    });
    expect(feed.entries[1]).toMatchObject({
      guid: "https://blog.example.com/posts/first",
      imageUrl: "https://blog.example.com/img/first.jpg",
      publishedAt: new Date("2026-11-16T08:30:00Z"),
    });
  });

  it("reads an Atom feed and turns HTML titles and summaries into text", () => {
    const feed = parseFeed(
      fixture("atom.xml"),
      "application/atom+xml",
      "https://atom.example.com/feed.xml",
    );

    expect(feed).toMatchObject({
      kind: "atom",
      title: "Atom Example",
      siteUrl: "https://atom.example.com/",
      faviconUrl: "https://atom.example.com/favicon.ico",
    });
    expect(feed.entries).toEqual([
      {
        guid: "urn:uuid:1225c695-cfb8-4ebb-aaaa-80da344efa6a",
        url: "https://atom.example.com/2026/11/entry",
        title: "Atom entry",
        author: "Bo",
        summary: "Some text",
        publishedAt: new Date("2026-11-18T18:30:02Z"),
      },
    ]);
  });

  it("reads a JSON Feed", () => {
    const feed = parseFeed(
      fixture("json-feed.json"),
      "application/feed+json",
      "https://json.example.com/feed.json",
    );

    expect(feed).toMatchObject({
      kind: "json",
      title: "JSON Example",
      siteUrl: "https://json.example.com/",
    });
    expect(feed.entries).toEqual([
      {
        guid: "42",
        url: "https://json.example.com/42",
        title: "Answer",
        author: "Cy",
        summary: "The answer",
        imageUrl: "https://json.example.com/42.png",
        publishedAt: new Date("2026-11-15T17:00:00Z"),
      },
    ]);
  });

  it("marks YouTube channel feeds and takes the video thumbnail", () => {
    const url = "https://www.youtube.com/feeds/videos.xml?channel_id=UCabcdefghijklmnopqrstuv";
    const feed = parseFeed(fixture("youtube.xml"), "text/xml", url);

    expect(feed.kind).toBe("youtube");
    expect(feed.entries[0]).toMatchObject({
      guid: "yt:video:VIDEOID0001",
      url: "https://www.youtube.com/watch?v=VIDEOID0001",
      title: "A video",
      summary: "Video description line",
      imageUrl: "https://i1.ytimg.com/vi/VIDEOID0001/hqdefault.jpg",
    });
  });

  it("resolves relative links against the feed URL and fills missing guids", () => {
    const feed = parseFeed(
      fixture("relative.xml"),
      "application/xml",
      "https://rel.example.com/blog/rss",
    );

    expect(feed.siteUrl).toBe("https://rel.example.com/");
    const [linked, titleOnly] = feed.entries;
    expect(linked).toEqual({
      guid: "https://rel.example.com/posts/a",
      url: "https://rel.example.com/posts/a",
      title: "No guid, no date",
    });
    expect(titleOnly?.url).toBeUndefined();
    expect(titleOnly?.publishedAt).toBeUndefined();
    expect(titleOnly?.guid).toMatch(/^[0-9a-f]{40}$/);
  });

  it("never keeps raw HTML and cuts long summaries", () => {
    const long = `<p>${"word ".repeat(200)}</p><script>steal()</script>`;
    const body = `<rss version="2.0"><channel><title>T</title><link>https://x.example/</link>
      <item><title>&lt;b&gt;Bold&lt;/b&gt;</title><link>https://x.example/a</link>
      <description><![CDATA[${long}]]></description></item></channel></rss>`;

    const [entry] = parseFeed(body, "application/rss+xml", "https://x.example/rss").entries;

    expect(entry?.title).toBe("Bold");
    expect(entry?.summary).not.toMatch(/[<>]|steal/);
    expect(entry?.summary?.length).toBeLessThanOrEqual(501);
    expect(entry?.summary?.endsWith("…")).toBe(true);
  });

  it("refuses a document that is not a feed", () => {
    expect(() =>
      parseFeed("<html><body>hi</body></html>", "text/xml", "https://x.example/"),
    ).toThrow(expect.objectContaining({ code: "feed_invalid" }));
  });
});
