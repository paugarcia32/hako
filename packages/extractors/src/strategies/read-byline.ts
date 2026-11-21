import { parseHTML } from "linkedom";
import type { FetchedPage } from "../models/fetched-page.js";
import type { PageByline } from "../models/page-byline.js";
import { jsonLdNodes } from "./read-metadata.js";
import { readScriptJson } from "./read-script-json.js";

type Document = ReturnType<typeof parseHTML>["document"];

function str(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function authorNames(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(authorNames);
  if (isRecord(value)) return authorNames(value.name);
  const name = str(value);
  return name ? [name] : [];
}

function toIsoDate(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const time = Date.parse(value);
  return Number.isNaN(time) ? undefined : new Date(time).toISOString();
}

function attr(document: Document, selector: string, name: string): string | undefined {
  return str(document.querySelector(selector)?.getAttribute(name));
}

function fromJsonLd(document: Document): PageByline {
  const found: PageByline = {};
  for (const script of document.querySelectorAll('script[type="application/ld+json"]')) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(script.textContent ?? "");
    } catch {
      // Broken JSON-LD is common; the meta tags may still say who wrote the page.
      continue;
    }
    for (const node of jsonLdNodes(parsed)) {
      const names = authorNames(node.author);
      if (!found.author && names.length > 0) found.author = names.join(", ");
      found.publishedAt ??= toIsoDate(str(node.datePublished)) ?? toIsoDate(str(node.uploadDate));
    }
  }
  return found;
}

function fromYoutubePlayer(html: string): string | undefined {
  const player = readScriptJson(html, "ytInitialPlayerResponse");
  if (!isRecord(player) || !isRecord(player.videoDetails)) return undefined;
  return str(player.videoDetails.author);
}

// Who wrote the page and when: JSON-LD, article meta tags, itemprops (YouTube) and the player data.
export function readPageByline(page: FetchedPage): PageByline {
  const { document } = parseHTML(page.html);
  const ld = fromJsonLd(document);
  const author =
    ld.author ??
    attr(document, 'meta[name="author"]', "content") ??
    attr(document, '[itemprop="author"] link[itemprop="name"]', "content") ??
    attr(document, '[itemprop="author"] meta[itemprop="name"]', "content") ??
    str(document.querySelector('[itemprop="author"] [itemprop="name"]')?.textContent) ??
    fromYoutubePlayer(page.html);
  const publishedAt =
    ld.publishedAt ??
    toIsoDate(attr(document, 'meta[property="article:published_time"]', "content")) ??
    toIsoDate(attr(document, 'meta[property="og:article:published_time"]', "content")) ??
    toIsoDate(attr(document, 'meta[itemprop="datePublished"]', "content")) ??
    toIsoDate(attr(document, 'meta[itemprop="uploadDate"]', "content")) ??
    toIsoDate(attr(document, 'meta[name="date"]', "content"));
  return {
    ...(author && { author }),
    ...(publishedAt && { publishedAt }),
  };
}
