import { z } from "zod";
import { htmlToText } from "../feeds/html-to-text.js";
import type { SiteAdapter } from "../models/site-adapter.js";
import { toResult } from "./to-result.js";

const HnItem = z.object({
  title: z.string().nullish(),
  text: z.string().nullish(),
  author: z.string().nullish(),
});

export const hackerNewsAdapter: SiteAdapter = {
  name: "hacker_news",
  matches: (url) =>
    url.hostname === "news.ycombinator.com" &&
    url.pathname === "/item" &&
    /^\d+$/.test(url.searchParams.get("id") ?? ""),
  async run(url, fetchJson) {
    const id = url.searchParams.get("id");
    const item = HnItem.parse(await fetchJson(`https://hn.algolia.com/api/v1/items/${id}`));
    if (!item.title) return undefined;
    return toResult("hacker_news", {
      title: item.title,
      siteName: "Hacker News",
      faviconUrl: "https://news.ycombinator.com/favicon.ico",
      description: item.author ? `Posted by ${item.author} on Hacker News` : undefined,
      contentMd: htmlToText(item.text ?? undefined),
    });
  },
};
