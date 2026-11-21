import { parseHTML } from "linkedom";
import { z } from "zod";
import type { FetchJson } from "../models/fetch-json.js";
import type { FetchedPage } from "../models/fetched-page.js";
import type { StrategyResult } from "../models/strategy-result.js";
import { toResult } from "../sites/to-result.js";

const Oembed = z.object({
  title: z.string().optional(),
  author_name: z.string().optional(),
  provider_name: z.string().optional(),
  thumbnail_url: z.string().optional(),
  type: z.string().optional(),
});

export function oembedUrl(page: FetchedPage): string | undefined {
  const { document } = parseHTML(page.html);
  const href = document
    .querySelector('link[rel="alternate"][type="application/json+oembed"]')
    ?.getAttribute("href");
  if (!href || !URL.canParse(href, page.url)) return undefined;
  const url = new URL(href, page.url);
  return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : undefined;
}

// Sites that publish oEmbed say what the page is even when its HTML hides it.
export async function readOembed(
  page: FetchedPage,
  fetchJson: FetchJson,
): Promise<StrategyResult | undefined> {
  const url = oembedUrl(page);
  if (!url) return undefined;
  const oembed = Oembed.safeParse(await fetchJson(url));
  if (!oembed.success || !oembed.data.title) return undefined;
  const { title, author_name: author, provider_name: provider, thumbnail_url: image } = oembed.data;
  return toResult("oembed", {
    title,
    siteName: provider,
    description: author ? `By ${author}` : undefined,
    imageUrl: image,
    kind: oembed.data.type === "video" ? "video" : undefined,
  });
}
