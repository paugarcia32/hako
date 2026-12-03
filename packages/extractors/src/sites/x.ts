import { parseHTML } from "linkedom";
import { z } from "zod";
import type { FetchJson } from "../models/fetch-json.js";
import type { SiteAdapter } from "../models/site-adapter.js";
import type { StrategyResult } from "../models/strategy-result.js";
import { toResult } from "./to-result.js";

const XOembed = z.object({ author_name: z.string().optional(), html: z.string().optional() });

const Post = z.object({
  text: z.string(),
  created_at: z.string().optional(),
  user: z.object({ name: z.string(), screen_name: z.string() }).optional(),
  entities: z
    .object({
      urls: z.array(z.object({ url: z.string(), expanded_url: z.string() })).optional(),
      media: z.array(z.object({ url: z.string() })).optional(),
    })
    .optional(),
  mediaDetails: z
    .array(
      z.object({
        type: z.string(),
        media_url_https: z.string(),
        video_info: z.object({ duration_millis: z.number().optional() }).optional(),
      }),
    )
    .optional(),
});
const Tweet = Post.extend({ quoted_tweet: Post.optional() });

const hosts = new Set([
  "x.com",
  "www.x.com",
  "twitter.com",
  "www.twitter.com",
  "mobile.twitter.com",
]);
const titleLength = 80;

function postText(html: string | undefined): string | undefined {
  if (!html) return undefined;
  const { document } = parseHTML(`<!doctype html><html><body>${html}</body></html>`);
  const text = document.querySelector("blockquote p")?.textContent?.replace(/\s+/g, " ").trim();
  return text || undefined;
}

function toTitle(text: string, author: string | undefined): string {
  const flat = text.replace(/\s+/g, " ").trim();
  const short = flat.length > titleLength ? `${flat.slice(0, titleLength - 1)}…` : flat;
  return author ? `${author} on X: “${short}”` : short;
}

// X sends `&`, `<` and `>` as entities and links as t.co: expand them, and drop media links, which become images.
function readableText(post: z.infer<typeof Post>): string {
  let text = post.text.replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&");
  for (const link of post.entities?.urls ?? []) text = text.replaceAll(link.url, link.expanded_url);
  for (const media of post.entities?.media ?? []) text = text.replaceAll(media.url, "");
  return text.trim();
}

// The public endpoint X's own embed widget reads; its token is derived from the post id.
function syndicationUrl(id: string): string {
  const token = ((Number(id) / 1e15) * Math.PI).toString(36).replace(/(0+|\.)/g, "");
  return `https://cdn.syndication.twimg.com/tweet-result?id=${id}&token=${token}`;
}

async function fromSyndication(
  id: string,
  fetchJson: FetchJson,
): Promise<StrategyResult | undefined> {
  const tweet = Tweet.parse(await fetchJson(syndicationUrl(id)));
  const text = readableText(tweet);
  const media = tweet.mediaDetails ?? [];
  const video = media.find((m) => m.type === "video" || m.type === "animated_gif");
  const images = media.map((m) => `![${m.type === "photo" ? "" : "Video"}](${m.media_url_https})`);
  const quoted = tweet.quoted_tweet;
  const quote = quoted
    ? [
        readableText(quoted),
        quoted.user ? `— ${quoted.user.name} (@${quoted.user.screen_name})` : "",
      ]
        .filter(Boolean)
        .join("\n\n")
        .replace(/^/gm, "> ")
    : "";
  const author = tweet.user?.name;
  const durationMs = video?.video_info?.duration_millis;
  const result = toResult("x", {
    title: toTitle(text || quoted?.text || "", author),
    siteName: "X",
    description: tweet.user ? `Post by ${tweet.user.name} (@${tweet.user.screen_name})` : undefined,
    imageUrl: media[0]?.media_url_https,
    contentMd: [text, ...images, quote].filter(Boolean).join("\n\n"),
    kind: video?.type === "video" ? "video" : "post",
    durationSeconds: durationMs ? Math.round(durationMs / 1000) : undefined,
  });
  if (author) result.author = author;
  const published = Date.parse(tweet.created_at ?? "");
  if (!Number.isNaN(published)) result.publishedAt = new Date(published).toISOString();
  return result;
}

async function fromOembed(url: URL, fetchJson: FetchJson): Promise<StrategyResult | undefined> {
  const oembed = XOembed.parse(
    await fetchJson(`https://publish.twitter.com/oembed?url=${encodeURIComponent(url.toString())}`),
  );
  const text = postText(oembed.html);
  if (!text) return undefined;
  const author = oembed.author_name;
  return toResult("x", {
    title: toTitle(text, author),
    siteName: "X",
    description: author ? `Post by ${author}` : undefined,
    contentMd: text,
    kind: "post",
  });
}

export const xAdapter: SiteAdapter = {
  name: "x",
  matches: (url) => hosts.has(url.hostname) && /\/status\/\d+/.test(url.pathname),
  async run(url, fetchJson) {
    const id = url.pathname.match(/\/status\/(\d+)/)?.[1];
    const full = id ? await fromSyndication(id, fetchJson).catch(() => undefined) : undefined;
    return full?.contentMd ? full : fromOembed(url, fetchJson);
  },
};
