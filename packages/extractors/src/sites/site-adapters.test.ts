import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { FetchJson } from "../models/fetch-json.js";
import type { FetchPage } from "../models/fetch-page.js";
import { githubAdapter } from "./github.js";
import { hackerNewsAdapter } from "./hacker-news.js";
import { instagramAdapter } from "./instagram.js";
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

const noPage: FetchPage = async (url) => {
  throw new Error(`no page for ${url}`);
};

describe("site adapters", () => {
  it.each([
    ["https://www.reddit.com/r/ErgoMechKeyboards/comments/1y12qwm/transparent_corne/", "reddit"],
    ["https://old.reddit.com/r/x/comments/abc/title/", "reddit"],
    ["https://news.ycombinator.com/item?id=121003", "hacker_news"],
    ["https://github.com/kepano/defuddle", "github"],
    ["https://github.com/kepano/defuddle/pull/1", "github"],
    ["https://x.com/jack/status/20", "x"],
    ["https://twitter.com/jack/status/20", "x"],
    ["https://www.instagram.com/p/DgqSvVqn29N/", "instagram"],
    ["https://www.instagram.com/reel/DgA982WhzxH/", "instagram"],
    ["https://www.instagram.com/reels/DgA982WhzxH/", "instagram"],
    ["https://www.instagram.com/nasa/p/DgqSvVqn29N/", "instagram"],
  ])("routes %s to %s", (url, name) => {
    expect(siteAdapters.find((a) => a.matches(new URL(url)))?.name).toBe(name);
  });

  it.each([
    "https://www.reddit.com/r/ErgoMechKeyboards/",
    "https://github.com/kepano/defuddle/blob/main/README.md",
    "https://github.com/settings/profile",
    "https://news.ycombinator.com/news",
    "https://x.com/jack",
    "https://www.instagram.com/nasa/",
    "https://www.instagram.com/reels/",
    "https://www.instagram.com/explore/tags/diy/",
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

    const result = await redditAdapter.run(url, fetchJson, noPage);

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
      noPage,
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

    const repo = await githubAdapter.run(
      new URL("https://github.com/kepano/defuddle"),
      fetchJson,
      noPage,
    );
    const pull = await githubAdapter.run(
      new URL("https://github.com/kepano/defuddle/pull/1"),
      fetchJson,
      noPage,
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

    const repo = await githubAdapter.run(
      new URL("https://github.com/kepano/defuddle"),
      fetchJson,
      noPage,
    );

    expect(repo).toMatchObject({ title: "kepano/defuddle", contentMd: "" });
  });

  it("reads a post on X with its text from its oEmbed when the full post is unavailable", async () => {
    const { fetchJson } = fakeJson({ "https://publish.twitter.com/oembed": "x-oembed.json" });

    const result = await xAdapter.run(new URL("https://x.com/jack/status/20"), fetchJson, noPage);

    expect(result).toMatchObject({
      via: "x",
      title: "jack on X: “just setting up my twttr”",
      contentMd: "just setting up my twttr",
      siteName: "X",
      kind: "post",
    });
  });

  it("reads a post on X with its expanded links, video and date", async () => {
    const { fetchJson, requested } = fakeJson({
      "https://cdn.syndication.twimg.com/tweet-result": "x-syndication.json",
    });

    const result = await xAdapter.run(
      new URL("https://x.com/mitchellh/status/2128542537535365125"),
      fetchJson,
      noPage,
    );

    expect(requested[0]).toMatch(
      /^https:\/\/cdn\.syndication\.twimg\.com\/tweet-result\?id=2128542537535365125&token=\w+$/,
    );
    expect(result).toMatchObject({
      via: "x",
      siteName: "X",
      description: "Post by Mitchell Hashimoto (@mitchellh)",
      kind: "video",
      durationSeconds: 32,
      author: "Mitchell Hashimoto",
      publishedAt: "2026-12-03T17:31:02.000Z",
      imageUrl:
        "https://pbs.twimg.com/amplify_video_thumb/2128541293550993408/img/fsDnA03bDbq0zqkb.jpg",
    });
    expect(result?.title).toMatch(/^Mitchell Hashimoto on X: “Meet Rex, now publicly available\./);
    expect(result?.contentMd).toContain("Windows. https://www.superlogical.com/rex");
    expect(result?.contentMd).not.toContain("t.co");
    expect(result?.contentMd).toContain(
      "![Video](https://pbs.twimg.com/amplify_video_thumb/2128541293550993408/img/fsDnA03bDbq0zqkb.jpg)",
    );
  });

  it("adds a Reddit post's gallery from its embed page, with captions", async () => {
    const { fetchJson } = fakeJson({
      "https://www.reddit.com/oembed": "reddit-gallery-oembed.json",
    });
    const pages: string[] = [];
    const fetchPage: FetchPage = async (url) => {
      pages.push(url);
      const html = readFileSync(
        new URL("./__fixtures__/reddit-embed.html", import.meta.url),
        "utf8",
      );
      return { url, html };
    };

    const result = await redditAdapter.run(
      new URL("https://www.reddit.com/r/homeoffice/comments/1ybn40w/"),
      fetchJson,
      fetchPage,
    );

    expect(pages).toEqual([
      "https://embed.reddit.com/r/homeoffice/comments/1ybn40w/i_took_yalls_advice_rearranged_my_home_office/",
    ]);
    const images = result?.contentMd.split("\n\n");
    expect(images).toHaveLength(8);
    expect(images?.every((md) => md.includes("](https://preview.redd.it/"))).toBe(true);
    expect(images?.[0]).toMatch(/^!\[After\]/);
    expect(images?.[1]).toMatch(/^!\[Before\]/);
    expect(images?.[2]).toMatch(/^!\[\]/);
    expect(result?.imageUrl).toContain("151mcvfffa5i1.jpeg?width=640&crop=smart");
  });

  it("keeps a Reddit post without images when its embed page fails", async () => {
    const { fetchJson } = fakeJson({
      "https://www.reddit.com/oembed": "reddit-gallery-oembed.json",
    });

    const result = await redditAdapter.run(
      new URL("https://www.reddit.com/r/homeoffice/comments/1ybn40w/"),
      fetchJson,
      noPage,
    );

    expect(result).toMatchObject({
      title: "I took y'all's advice! Rearranged my home office.",
      contentMd: "",
    });
  });

  describe("instagram", () => {
    const embedPage = (name: string) => {
      const pages: string[] = [];
      const agents: (string | undefined)[] = [];
      const fetchPage: FetchPage = async (url, options) => {
        pages.push(url);
        agents.push(options?.userAgent);
        return {
          url,
          html: readFileSync(new URL(`./__fixtures__/${name}`, import.meta.url), "utf8"),
        };
      };
      return { fetchPage, pages, agents };
    };
    const noJson: FetchJson = async (url) => {
      throw new Error(`no JSON for ${url}`);
    };

    it("reads a post's author, caption and image from its embed page", async () => {
      const { fetchPage, pages, agents } = embedPage("instagram-embed-post.html");

      const result = await instagramAdapter.run(
        new URL("https://www.instagram.com/nasa/p/DgqSvVqn29N/?igsh=abc"),
        noJson,
        fetchPage,
      );

      expect(pages).toEqual(["https://www.instagram.com/p/DgqSvVqn29N/embed/captioned/"]);
      expect(agents).toEqual(["Hako/1.0"]);
      expect(result).toMatchObject({
        via: "instagram",
        title:
          "@hako.example on Instagram: “Finally finished the walnut bookshelf. Three weekends & one very patient neighb…”",
        siteName: "Instagram",
        description: "Post by @hako.example",
        author: "@hako.example",
        kind: "post",
        imageUrl:
          "https://instagram.fbcn15-1.fna.fbcdn.net/v/t51.82787-15/shelf.jpg?stp=dst-jpg_e35_tt6&_nc_cat=104&oe=6B25D1B8",
        contentMd: [
          "Finally finished the walnut bookshelf. Three weekends & one very patient neighbour.",
          "Plans are at hako.example/shelf, thanks @woodshop.example!",
          "#woodworking #diy",
        ].join("\n\n"),
      });
    });

    it("reads a reel from the singular embed path, as a video", async () => {
      const { fetchPage, pages } = embedPage("instagram-embed-reel.html");

      const result = await instagramAdapter.run(
        new URL("https://www.instagram.com/reels/DgA982WhzxH/"),
        noJson,
        fetchPage,
      );

      expect(pages).toEqual(["https://www.instagram.com/reel/DgA982WhzxH/embed/captioned/"]);
      expect(result).toMatchObject({
        title: "@datos.example on Instagram: “#fintech #ia #tech”",
        description: "Reel by @datos.example",
        kind: "video",
        contentMd: "#fintech #ia #tech",
      });
    });

    it("leaves a post whose embed is unavailable to the page", async () => {
      const { fetchPage } = embedPage("instagram-embed-unavailable.html");

      const result = await instagramAdapter.run(
        new URL("https://www.instagram.com/p/private1/"),
        noJson,
        fetchPage,
      );

      expect(result).toBeUndefined();
    });
  });
});
