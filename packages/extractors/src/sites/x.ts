import { parseHTML } from "linkedom";
import { z } from "zod";
import type { SiteAdapter } from "../models/site-adapter.js";
import { toResult } from "./to-result.js";

const XOembed = z.object({ author_name: z.string().optional(), html: z.string().optional() });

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

export const xAdapter: SiteAdapter = {
  name: "x",
  matches: (url) => hosts.has(url.hostname) && /\/status\/\d+/.test(url.pathname),
  async run(url, fetchJson) {
    const oembed = XOembed.parse(
      await fetchJson(
        `https://publish.twitter.com/oembed?url=${encodeURIComponent(url.toString())}`,
      ),
    );
    const text = postText(oembed.html);
    if (!text) return undefined;
    const short = text.length > titleLength ? `${text.slice(0, titleLength - 1)}…` : text;
    const author = oembed.author_name;
    return toResult("x", {
      title: author ? `${author} on X: “${short}”` : short,
      siteName: "X",
      description: author ? `Post by ${author}` : undefined,
      contentMd: text,
      kind: "post",
    });
  },
};
