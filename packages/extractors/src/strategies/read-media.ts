import { parseHTML } from "linkedom";
import type { FetchedPage } from "../models/fetched-page.js";
import type { PageMedia } from "../models/page-media.js";
import type { StrategyResult } from "../models/strategy-result.js";
import { parseIsoDuration } from "./parse-iso-duration.js";
import { jsonLdNodes } from "./read-metadata.js";

function metaContent(document: ReturnType<typeof parseHTML>["document"], selector: string) {
  return document.querySelector(selector)?.getAttribute("content")?.trim() || undefined;
}

function isVideoObject(node: Record<string, unknown>): boolean {
  const type = node["@type"];
  return (Array.isArray(type) ? type : [type]).includes("VideoObject");
}

function jsonLdVideoDuration(document: ReturnType<typeof parseHTML>["document"]) {
  let found = false;
  let duration: number | undefined;
  for (const script of document.querySelectorAll('script[type="application/ld+json"]')) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(script.textContent ?? "");
    } catch {
      // Broken JSON-LD is common; the meta tags may still say what the page is.
      continue;
    }
    for (const node of jsonLdNodes(parsed).filter(isVideoObject)) {
      found = true;
      if (typeof node.duration === "string") duration ??= parseIsoDuration(node.duration);
    }
  }
  return { found, duration };
}

function seconds(value: string | undefined): number | undefined {
  const parsed = value ? Number(value) : Number.NaN;
  return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : undefined;
}

// Is the page itself a video, and how long: Open Graph, JSON-LD VideoObject, YouTube's itemprop.
export function readPageMedia(page: FetchedPage): PageMedia {
  const { document } = parseHTML(page.html);
  const ld = jsonLdVideoDuration(document);
  const ogType = metaContent(document, 'meta[property="og:type"], meta[name="og:type"]');
  if (!ld.found && !ogType?.toLowerCase().startsWith("video")) return {};
  const itemprop = metaContent(document, 'meta[itemprop="duration"]');
  const durationSeconds =
    ld.duration ??
    (itemprop ? parseIsoDuration(itemprop) : undefined) ??
    seconds(
      metaContent(
        document,
        'meta[property="og:video:duration"], meta[property="video:duration"], meta[name="og:video:duration"]',
      ),
    );
  return durationSeconds === undefined ? { kind: "video" } : { kind: "video", durationSeconds };
}

export function withPageMedia(result: StrategyResult, media: PageMedia): StrategyResult {
  const kind = result.kind ?? media.kind;
  const durationSeconds = result.durationSeconds ?? media.durationSeconds;
  const author = result.author ?? media.author;
  const publishedAt = result.publishedAt ?? media.publishedAt;
  const transcript = result.transcript ?? media.transcript;
  return {
    ...result,
    ...(kind && { kind }),
    ...(durationSeconds !== undefined && { durationSeconds }),
    ...(author && { author }),
    ...(publishedAt && { publishedAt }),
    ...(transcript && { transcript }),
  };
}
