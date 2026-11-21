import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { FetchJson } from "../models/fetch-json.js";
import { githubAdapter } from "./github.js";
import { hackerNewsAdapter } from "./hacker-news.js";
import { redditAdapter } from "./reddit.js";
import { siteAdapters } from "./site-adapters.js";
import { xAdapter } from "./x.js";

const fixture = (name: string): unknown =>
  JSON.parse(readFileSync(new URL(`./__fixtures__/${name}`, import.meta.url), "utf8"));

function fakeJson(routes: Record<string, string>) {
  const requested: string[] = [];
  const fetchJson: FetchJson = async (url) => {
    requested.push(url);
    const name = Object.entries(routes).find(([prefix]) => url.startsWith(prefix))?.[1];
    if (!name) throw new Error(`no fixture for ${url}`);
    return fixture(name);
  };
  return { fetchJson, requested };
}

describe("site adapters", () => {
  it.each([
    ["https://www.reddit.com/r/ErgoMechKeyboards/comments/1y12qwm/transparent_corne/", "reddit"],
    ["https://old.reddit.com/r/x/comments/abc/title/", "reddit"],
    ["https://news.ycombinator.com/item?id=121003", "hacker_news"],
    ["https://github.com/kepano/defuddle", "github"],
    ["https://github.com/kepano/defuddle/pull/1", "github"],
    ["https://x.com/jack/status/20", "x"],
    ["https://twitter.com/jack/status/20", "x"],
  ])("routes %s to %s", (url, name) => {
    expect(siteAdapters.find((a) => a.matches(new URL(url)))?.name).toBe(name);
  });

  it.each([
    "https://www.reddit.com/r/ErgoMechKeyboards/",
    "https://github.com/kepano/defuddle/blob/main/README.md",
    "https://github.com/settings/profile",
    "https://news.ycombinator.com/news",
    "https://x.com/jack",
    "https://example.com/comments/1",
  ])("leaves %s to the page", (url) => {
    expect(siteAdapters.find((a) => a.matches(new URL(url)))).toBeUndefined();
  });

  it("reads a Reddit post's title, author and subreddit from its oEmbed", async () => {
    const { fetchJson, requested } = fakeJson({
      "https://www.reddit.com/oembed": "reddit-oembed.json",
    });
    const url = new URL(
      "https://www.reddit.com/r/ErgoMechKeyboards/comments/1y12qwm/transparent_corne/",
    );

    const result = await redditAdapter.run(url, fetchJson);

    expect(requested[0]).toBe(
      `https://www.reddit.com/oembed?url=${encodeURIComponent(url.toString())}`,
    );
    expect(result).toEqual({
      via: "reddit",
      title: "Transparent corne",
      siteName: "r/ErgoMechKeyboards",
      faviconUrl: "https://www.reddit.com/favicon.ico",
      description: "Posted by u/IlyaOnline in r/ErgoMechKeyboards",
      contentMd: "",
      wordCount: 0,
    });
  });

  it("reads an Ask HN post with its text as plain text", async () => {
    const { fetchJson } = fakeJson({ "https://hn.algolia.com/api/v1/items/121003": "hn-ask.json" });

    const result = await hackerNewsAdapter.run(
      new URL("https://news.ycombinator.com/item?id=121003"),
      fetchJson,
    );

    expect(result).toMatchObject({
      via: "hacker_news",
      siteName: "Hacker News",
      faviconUrl: "https://news.ycombinator.com/favicon.ico",
    });
    expect(result?.title).toBeTruthy();
    expect(result?.contentMd).toContain("Next Iteration");
    expect(result?.contentMd).not.toContain("<");
  });

  it("reads a repo's description and README, and a pull request's title", async () => {
    const { fetchJson } = fakeJson({
      "https://api.github.com/repos/kepano/defuddle/readme": "github-readme.json",
      "https://api.github.com/repos/kepano/defuddle/issues/1": "github-issue.json",
      "https://api.github.com/repos/kepano/defuddle": "github-repo.json",
    });

    const repo = await githubAdapter.run(new URL("https://github.com/kepano/defuddle"), fetchJson);
    const pull = await githubAdapter.run(
      new URL("https://github.com/kepano/defuddle/pull/1"),
      fetchJson,
    );

    expect(repo).toMatchObject({
      title: "kepano/defuddle",
      description: "Get the main content of any page as Markdown.",
    });
    expect(repo?.contentMd).toContain("Defuddle");
    expect(pull).toMatchObject({
      title: "Footnotes",
      siteName: "kepano/defuddle",
      description: "Pull request #1 by kepano",
    });
  });

  it("keeps a repo without a README", async () => {
    const fetchJson: FetchJson = async (url) => {
      if (url.endsWith("/readme")) throw new Error("404");
      return fixture("github-repo.json");
    };

    const repo = await githubAdapter.run(new URL("https://github.com/kepano/defuddle"), fetchJson);

    expect(repo).toMatchObject({ title: "kepano/defuddle", contentMd: "" });
  });

  it("reads a post on X with its text", async () => {
    const { fetchJson } = fakeJson({ "https://publish.twitter.com/oembed": "x-oembed.json" });

    const result = await xAdapter.run(new URL("https://x.com/jack/status/20"), fetchJson);

    expect(result).toMatchObject({
      via: "x",
      title: "jack on X: “just setting up my twttr”",
      contentMd: "just setting up my twttr",
      siteName: "X",
      kind: "post",
    });
  });
});
