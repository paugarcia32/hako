import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createFeedFetcher } from "../fetch/create-page-fetcher.js";
import { fetchError } from "../fetch/fetch-error.js";
import type { FetchFeed } from "../models/fetch-feed.js";
import { discoverFeeds } from "./discover-feeds.js";

const fixture = (name: string) =>
  readFileSync(new URL(`./__fixtures__/${name}`, import.meta.url), "utf8");

type Served = { file: string; type: string };

function fakeFetchFeed(routes: Record<string, Served>, requested: string[] = []): FetchFeed {
  return async (url) => {
    requested.push(url);
    const served = routes[url];
    if (!served) {
      throw fetchError("fetch_http_4xx", "The site refused the page", { url, status: 404 });
    }
    return {
      kind: "fetched",
      url,
      redirectedPermanently: false,
      body: fixture(served.file),
      contentType: served.type,
    };
  };
}

const rss = (file = "rss2.xml"): Served => ({ file, type: "application/rss+xml" });
const html = (file: string): Served => ({ file, type: "text/html" });

describe("discoverFeeds", () => {
  it("returns the feed itself when the URL is a feed", async () => {
    const fetchFeed = fakeFetchFeed({ "https://blog.example.com/feed.xml": rss() });

    const found = await discoverFeeds("https://blog.example.com/feed.xml", fetchFeed);

    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({
      url: "https://blog.example.com/feed.xml",
      feed: { title: "Example Blog", kind: "rss" },
      lastEntryAt: new Date("2026-11-17T09:00:00Z"),
    });
    expect(found[0]?.entryCountPerMonth).toBeGreaterThan(0);
  });

  it("follows the one alternate link of an HTML page", async () => {
    const fetchFeed = fakeFetchFeed({
      "https://blog.example.com/": html("blog-one-feed.html"),
      "https://blog.example.com/feed.xml": rss(),
    });

    const found = await discoverFeeds("blog.example.com", fetchFeed);

    expect(found.map((f) => f.url)).toEqual(["https://blog.example.com/feed.xml"]);
  });

  it("offers every feed an HTML page links to", async () => {
    const fetchFeed = fakeFetchFeed({
      "https://blog.example.com/": html("blog-two-feeds.html"),
      "https://blog.example.com/feed.xml": rss(),
      "https://blog.example.com/comments.atom": { file: "atom.xml", type: "application/atom+xml" },
    });

    const found = await discoverFeeds("https://blog.example.com/", fetchFeed);

    expect(found.map((f) => [f.url, f.feed.title])).toEqual([
      ["https://blog.example.com/feed.xml", "Example Blog"],
      ["https://blog.example.com/comments.atom", "Atom Example"],
    ]);
  });

  it("tries the usual paths when the page links to no feed", async () => {
    const requested: string[] = [];
    const fetchFeed = fakeFetchFeed(
      {
        "https://plain.example.com/": html("plain-page.html"),
        "https://plain.example.com/rss.xml": rss(),
      },
      requested,
    );

    const found = await discoverFeeds("https://plain.example.com/", fetchFeed);

    expect(found.map((f) => f.url)).toEqual(["https://plain.example.com/rss.xml"]);
    expect(requested).toContain("https://plain.example.com/feed");
  });

  it.each([
    ["/channel/ URL", "https://www.youtube.com/channel/UCabcdefghijklmnopqrstuv/videos", false],
    ["@handle", "https://www.youtube.com/@somechannel", true],
  ])("resolves a YouTube %s to the channel feed", async (_name, input, needsPage) => {
    const feedUrl = "https://www.youtube.com/feeds/videos.xml?channel_id=UCabcdefghijklmnopqrstuv";
    const requested: string[] = [];
    const fetchFeed = fakeFetchFeed(
      {
        "https://www.youtube.com/@somechannel": html("youtube-handle.html"),
        [feedUrl]: { file: "youtube.xml", type: "text/xml" },
      },
      requested,
    );

    const found = await discoverFeeds(input, fetchFeed);

    expect(found.map((f) => [f.url, f.feed.kind])).toEqual([[feedUrl, "youtube"]]);
    expect(requested.includes(input)).toBe(needsPage);
  });

  it("resolves a YouTube playlist to the playlist feed", async () => {
    const feedUrl = "https://www.youtube.com/feeds/videos.xml?playlist_id=PL123";
    const fetchFeed = fakeFetchFeed({ [feedUrl]: { file: "youtube.xml", type: "text/xml" } });

    const found = await discoverFeeds("https://www.youtube.com/playlist?list=PL123", fetchFeed);

    expect(found.map((f) => f.url)).toEqual([feedUrl]);
  });

  it("reports what it checked and the homepage when a sub-page has no feed", async () => {
    const fetchFeed = fakeFetchFeed({
      "https://plain.example.com/about/team": html("plain-page.html"),
    });

    const error = await discoverFeeds("https://plain.example.com/about/team", fetchFeed).catch(
      (err: unknown) => err,
    );

    expect(error).toMatchObject({
      code: "feed_not_found",
      details: {
        homepageUrl: "https://plain.example.com/",
        checked: expect.arrayContaining([
          "https://plain.example.com/about/team",
          "https://plain.example.com/feed",
          "https://plain.example.com/index.xml",
        ]),
      },
    });
  });

  it("still looks for a feed when the page itself is missing", async () => {
    const fetchFeed = fakeFetchFeed({});

    const error = await discoverFeeds("https://plain.example.com/blog/gone", fetchFeed).catch(
      (err: unknown) => err,
    );

    expect(error).toMatchObject({
      code: "feed_not_found",
      details: { homepageUrl: "https://plain.example.com/" },
    });
  });

  it("refuses an address that is not http", async () => {
    await expect(discoverFeeds("ftp://x.example/", fakeFetchFeed({}))).rejects.toMatchObject({
      code: "invalid_url",
    });
  });

  it("goes through the SSRF guard of the fetcher", async () => {
    const fetchFeed = createFeedFetcher({
      allowPrivate: false,
      resolveHost: async () => ["10.0.0.5"],
    });

    await expect(discoverFeeds("https://intranet.example/", fetchFeed)).rejects.toMatchObject({
      code: "fetch_blocked",
    });
  });
});
