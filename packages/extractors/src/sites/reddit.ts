import { z } from "zod";
import type { SiteAdapter } from "../models/site-adapter.js";
import { toResult } from "./to-result.js";

const RedditOembed = z.object({
  title: z.string().optional(),
  author_name: z.string().optional(),
  html: z.string().optional(),
});

const hosts = new Set([
  "reddit.com",
  "www.reddit.com",
  "old.reddit.com",
  "new.reddit.com",
  "redd.it",
]);

// Reddit blocks its pages and `.json` for programs; its oEmbed is public. It has no post text.
export const redditAdapter: SiteAdapter = {
  name: "reddit",
  matches: (url) =>
    hosts.has(url.hostname) && (url.hostname === "redd.it" || url.pathname.includes("/comments/")),
  async run(url, fetchJson) {
    const oembed = RedditOembed.parse(
      await fetchJson(`https://www.reddit.com/oembed?url=${encodeURIComponent(url.toString())}`),
    );
    if (!oembed.title) return undefined;
    const subreddit = oembed.html?.match(/reddit\.com\/r\/(\w+)/)?.[1];
    const siteName = subreddit ? `r/${subreddit}` : "Reddit";
    const by = oembed.author_name ? `Posted by u/${oembed.author_name}` : undefined;
    return toResult("reddit", {
      title: oembed.title,
      siteName,
      faviconUrl: "https://www.reddit.com/favicon.ico",
      description: by && subreddit ? `${by} in r/${subreddit}` : by,
    });
  },
};
