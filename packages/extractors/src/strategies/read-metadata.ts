import { parseHTML } from "linkedom";
import type { FetchedPage } from "../models/fetched-page.js";
import type { JsonLdFields } from "../models/json-ld-fields.js";
import type { StrategyResult } from "../models/strategy-result.js";
import { toResult } from "../sites/to-result.js";

const jsonLdTypes = new Set([
  "Article",
  "NewsArticle",
  "BlogPosting",
  "SocialMediaPosting",
  "DiscussionForumPosting",
  "VideoObject",
]);

function str(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function jsonLdNodes(value: unknown): Record<string, unknown>[] {
  if (Array.isArray(value)) return value.flatMap(jsonLdNodes);
  if (!isRecord(value)) return [];
  return [value, ...jsonLdNodes(value["@graph"])];
}

function hasType(node: Record<string, unknown>): boolean {
  const type = node["@type"];
  const types = Array.isArray(type) ? type : [type];
  return types.some((t) => typeof t === "string" && jsonLdTypes.has(t));
}

function imageOf(value: unknown): string | undefined {
  if (Array.isArray(value)) return imageOf(value[0]);
  if (isRecord(value)) return str(value.url);
  return str(value);
}

function fromJsonLd(document: Document): JsonLdFields {
  for (const script of document.querySelectorAll('script[type="application/ld+json"]')) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(script.textContent ?? "");
    } catch {
      // Broken JSON-LD is common; the other scripts and the meta tags may still be fine.
      continue;
    }
    const node = jsonLdNodes(parsed).find(hasType);
    if (!node) continue;
    const found: JsonLdFields = {};
    const title = str(node.headline) ?? str(node.name);
    const description = str(node.description);
    const imageUrl = imageOf(node.image ?? node.thumbnailUrl);
    const body = str(node.articleBody) ?? str(node.text);
    if (title) found.title = title;
    if (description) found.description = description;
    if (imageUrl) found.imageUrl = imageUrl;
    if (body) found.body = body;
    return found;
  }
  return {};
}

type Document = ReturnType<typeof parseHTML>["document"];

function metaReader(document: Document) {
  return (...names: string[]) => {
    for (const name of names) {
      const content = document
        .querySelector(`meta[property="${name}"], meta[name="${name}"]`)
        ?.getAttribute("content");
      if (content?.trim()) return content.trim();
    }
    return undefined;
  };
}

function absoluteImage(image: string | undefined, base: string): string | undefined {
  if (!image || !URL.canParse(image, base)) return undefined;
  const url = new URL(image, base);
  return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : undefined;
}

// Every picture the page declares for itself, best first: JSON-LD, Open Graph, Twitter card.
export function pageImages(page: FetchedPage): string[] {
  const { document } = parseHTML(page.html);
  const meta = metaReader(document);
  const images = [
    fromJsonLd(document).imageUrl,
    meta("og:image:secure_url", "og:image"),
    meta("og:image:url"),
    meta("twitter:image", "twitter:image:src"),
  ].map((image) => absoluteImage(image, page.url));
  return [...new Set(images.filter((image) => image !== undefined))];
}

// Open Graph, Twitter cards and JSON-LD: what the page says about itself, even with no text.
export function readMetadata(page: FetchedPage): StrategyResult | undefined {
  const { document } = parseHTML(page.html);
  const meta = metaReader(document);
  const ld = fromJsonLd(document);
  const image = ld.imageUrl ?? meta("og:image", "twitter:image");
  const result = toResult("metadata", {
    title: meta("og:title", "twitter:title") ?? ld.title,
    description: meta("og:description", "twitter:description", "description") ?? ld.description,
    siteName: meta("og:site_name"),
    imageUrl: absoluteImage(image, page.url),
    contentMd: ld.body,
  });
  return result.title || result.description ? result : undefined;
}
