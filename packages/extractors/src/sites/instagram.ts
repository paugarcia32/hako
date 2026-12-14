import { parseHTML } from "linkedom";
import type { SiteAdapter } from "../models/site-adapter.js";
import { postTitle } from "./post-title.js";
import { toResult } from "./to-result.js";

const hosts = new Set(["instagram.com", "www.instagram.com"]);
// Instagram serves the embed's markup to programs; a browser User-Agent gets a page without the post.
const userAgent = "Hako/1.0";
// `/p/<code>`, `/reel/<code>`, `/reels/<code>`, `/tv/<code>`, also after a profile name: `/nasa/p/<code>`.
const postPath = /^\/(?:[\w.]+\/)?(p|reels?|tv)\/([\w-]+)/;

function embedUrl(url: URL): string | undefined {
  const [, kind, code] = url.pathname.match(postPath) ?? [];
  if (!kind || !code) return undefined;
  const path = kind === "p" || kind === "tv" ? "p" : "reel";
  return `https://www.instagram.com/${path}/${code}/embed/captioned/`;
}

function captionText(document: ReturnType<typeof parseHTML>["document"]): string {
  const caption = document.querySelector(".Caption");
  if (!caption) return "";
  for (const extra of caption.querySelectorAll(".CaptionUsername, .CaptionComments")) {
    extra.remove();
  }
  for (const br of caption.querySelectorAll("br")) br.replaceWith("\n");
  const text: string = caption.textContent ?? "";
  return text
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join("\n\n");
}

// Instagram shows programs a login wall; its embed page, made for other sites, has the post's author, caption and image.
export const instagramAdapter: SiteAdapter = {
  name: "instagram",
  matches: (url) => hosts.has(url.hostname) && postPath.test(url.pathname),
  async run(url, _fetchJson, fetchPage) {
    const embed = embedUrl(url);
    if (!embed) return undefined;
    const { document } = parseHTML((await fetchPage(embed, { userAgent })).html);
    const username = document.querySelector(".Header .UsernameText")?.textContent?.trim();
    const image = document.querySelector("img.EmbeddedMediaImage")?.getAttribute("src");
    const caption = captionText(document);
    if (!username) return undefined;
    const isVideo =
      /^\/(?:[\w.]+\/)?reels?\//.test(url.pathname) ||
      document.querySelector(".PlayButtonSprite") !== null;
    const result = toResult("instagram", {
      title: postTitle(caption, `@${username}`, "Instagram"),
      siteName: "Instagram",
      faviconUrl: "https://www.instagram.com/favicon.ico",
      description: `${isVideo ? "Reel" : "Post"} by @${username}`,
      imageUrl: image && URL.canParse(image) ? image : undefined,
      contentMd: caption,
      kind: isVideo ? "video" : "post",
    });
    result.author = `@${username}`;
    return result;
  },
};
