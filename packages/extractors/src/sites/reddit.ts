import { parseHTML } from "linkedom";
import { z } from "zod";
import type { FetchPage } from "../models/fetch-page.js";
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
const imageHosts = new Set(["preview.redd.it", "i.redd.it"]);

function postUrl(oembedHtml: string | undefined): URL | undefined {
  const href = oembedHtml?.match(
    /href="(https:\/\/www\.reddit\.com\/r\/\w+\/comments\/[^"]+)"/,
  )?.[1];
  return href && URL.canParse(href) ? new URL(href) : undefined;
}

// The embed page is the one Reddit page served to programs; it has the post's images but not its text.
async function embedImages(post: URL, title: string, fetchPage: FetchPage) {
  const embed = new URL(post.pathname, "https://embed.reddit.com");
  const { document } = parseHTML((await fetchPage(embed.toString())).html);
  const images = new Map<string, string>();
  for (const img of document.querySelectorAll("img")) {
    const src = img.getAttribute("src");
    if (!src || !URL.canParse(src) || !imageHosts.has(new URL(src).hostname)) continue;
    const caption = (img.getAttribute("alt") ?? "").replace(/^r\/\w+ - /, "").trim();
    images.set(src, caption === title ? "" : caption);
  }
  return [...images];
}

// Reddit blocks its pages and `.json` for programs; its oEmbed is public. Neither has the post text.
export const redditAdapter: SiteAdapter = {
  name: "reddit",
  matches: (url) =>
    hosts.has(url.hostname) && (url.hostname === "redd.it" || url.pathname.includes("/comments/")),
  async run(url, fetchJson, fetchPage) {
    const oembed = RedditOembed.parse(
      await fetchJson(`https://www.reddit.com/oembed?url=${encodeURIComponent(url.toString())}`),
    );
    if (!oembed.title) return undefined;
    const subreddit = oembed.html?.match(/reddit\.com\/r\/(\w+)/)?.[1];
    const siteName = subreddit ? `r/${subreddit}` : "Reddit";
    const by = oembed.author_name ? `Posted by u/${oembed.author_name}` : undefined;
    const post = postUrl(oembed.html);
    const images = post ? await embedImages(post, oembed.title, fetchPage).catch(() => []) : [];
    return toResult("reddit", {
      title: oembed.title,
      siteName,
      faviconUrl: "https://www.reddit.com/favicon.ico",
      description: by && subreddit ? `${by} in r/${subreddit}` : by,
      imageUrl: images[0]?.[0],
      contentMd: images
        .map(([src, caption]) => `![${caption.replace(/[[\]]/g, "")}](${src})`)
        .join("\n\n"),
    });
  },
};
