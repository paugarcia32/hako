import { AppError, NotFoundError, ValidationError } from "@hako/errors";
import { parseHTML } from "linkedom";
import type { FeedCandidate } from "../models/feed-candidate.js";
import type { FetchFeed } from "../models/fetch-feed.js";
import type { ParsedFeed } from "../models/parsed-feed.js";
import { absoluteHttpUrl } from "./feed-urls.js";
import { parseFeed } from "./parse-feed.js";

const alternateTypes = new Set([
  "application/rss+xml",
  "application/atom+xml",
  "application/feed+json",
  "application/json",
]);
const usualPaths = ["/feed", "/rss.xml", "/atom.xml", "/feed.xml", "/index.xml"];
const maxUsualHits = 2;
const youtubeFeed = "https://www.youtube.com/feeds/videos.xml";
const dayMs = 24 * 60 * 60 * 1000;

function isHtml(contentType: string | undefined, body: string): boolean {
  if (contentType) return contentType === "text/html" || contentType === "application/xhtml+xml";
  return /^\s*(<!doctype html|<html)/i.test(body);
}

function entryCountPerMonth(feed: ParsedFeed): number {
  const dates = feed.entries.flatMap((e) => e.publishedAt?.getTime() ?? []);
  if (dates.length < 2) return dates.length;
  const spanDays = (Math.max(...dates) - Math.min(...dates)) / dayMs;
  if (spanDays < 1) return dates.length;
  return Math.round(((dates.length - 1) / spanDays) * 30);
}

function toCandidate(url: string, feed: ParsedFeed): FeedCandidate {
  const candidate: FeedCandidate = { url, feed, entryCountPerMonth: entryCountPerMonth(feed) };
  const last = Math.max(...feed.entries.flatMap((e) => e.publishedAt?.getTime() ?? []));
  if (Number.isFinite(last)) candidate.lastEntryAt = new Date(last);
  return candidate;
}

function isYoutubeHost(url: URL): boolean {
  return url.hostname === "youtube.com" || url.hostname.endsWith(".youtube.com");
}

function youtubeFeedFromUrl(url: URL): string | undefined {
  const channel = url.pathname.match(/^\/channel\/(UC[\w-]+)/)?.[1];
  if (channel) return `${youtubeFeed}?channel_id=${channel}`;
  const list = url.searchParams.get("list");
  if (list && (url.pathname === "/playlist" || url.pathname === "/watch")) {
    return `${youtubeFeed}?playlist_id=${list}`;
  }
  return undefined;
}

function youtubeChannelInPage(html: string): string | undefined {
  return (
    html.match(
      /<link[^>]+rel="canonical"[^>]+href="https:\/\/www\.youtube\.com\/channel\/(UC[\w-]+)"/,
    )?.[1] ??
    html.match(/<meta[^>]+itemprop="(?:identifier|channelId)"[^>]+content="(UC[\w-]+)"/)?.[1] ??
    html.match(/"(?:channelId|externalId)":"(UC[\w-]+)"/)?.[1]
  );
}

function alternateLinks(html: string, base: string): string[] {
  const { document } = parseHTML(html);
  const links: string[] = [];
  for (const link of document.querySelectorAll("link[rel~='alternate'][href]")) {
    const type = link.getAttribute("type")?.split(";")[0]?.trim().toLowerCase();
    if (!type || !alternateTypes.has(type)) continue;
    const href = absoluteHttpUrl(link.getAttribute("href") ?? undefined, base);
    if (href && !links.includes(href)) links.push(href);
  }
  return links;
}

function parseInput(input: string): URL {
  const raw = input.trim();
  const withScheme = /^[a-z][a-z\d+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`;
  if (!URL.canParse(withScheme)) {
    throw new ValidationError("invalid_url", "This is not a valid address", { url: input });
  }
  const url = new URL(withScheme);
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new ValidationError("invalid_url", "Only http and https addresses can be followed", {
      url: input,
    });
  }
  return url;
}

export async function fetchFeedAt(url: string, fetchFeed: FetchFeed): Promise<FeedCandidate> {
  const res = await fetchFeed(url);
  if (res.kind === "not_modified" || isHtml(res.contentType, res.body)) {
    throw new ValidationError("not_a_feed", "This address is not a feed", { url });
  }
  const candidate = toCandidate(res.url, parseFeed(res.body, res.contentType, res.url));
  if (res.etag) candidate.etag = res.etag;
  if (res.lastModified) candidate.lastModified = res.lastModified;
  return candidate;
}

// A candidate that fails to load is just not offered; the others still are.
async function tryCandidate(url: string, fetchFeed: FetchFeed): Promise<FeedCandidate | undefined> {
  try {
    return await fetchFeedAt(url, fetchFeed);
  } catch (err) {
    if (err instanceof AppError) return undefined;
    throw err;
  }
}

async function candidatesAt(urls: string[], fetchFeed: FetchFeed): Promise<FeedCandidate[]> {
  const found = await Promise.all(urls.map((u) => tryCandidate(u, fetchFeed)));
  const seen = new Set<string>();
  return found.flatMap((c) => {
    if (!c || seen.has(c.url)) return [];
    seen.add(c.url);
    return [c];
  });
}

export async function discoverFeeds(input: string, fetchFeed: FetchFeed): Promise<FeedCandidate[]> {
  const url = parseInput(input);
  const checked: string[] = [];

  const directYoutube = isYoutubeHost(url) ? youtubeFeedFromUrl(url) : undefined;
  if (directYoutube) {
    checked.push(directYoutube);
    return [await fetchFeedAt(directYoutube, fetchFeed)];
  }

  checked.push(url.toString());
  const res = await fetchFeed(url.toString()).catch((err: unknown) => {
    // A missing page can still have a feed elsewhere on its site; other failures are reported.
    if (err instanceof AppError && err.code === "fetch_http_4xx") return undefined;
    throw err;
  });
  if (res?.kind === "fetched" && !isHtml(res.contentType, res.body)) {
    return [toCandidate(res.url, parseFeed(res.body, res.contentType, res.url))];
  }

  if (res?.kind === "fetched") {
    if (isYoutubeHost(url)) {
      const channel = youtubeChannelInPage(res.body);
      if (channel) {
        const feedUrl = `${youtubeFeed}?channel_id=${channel}`;
        checked.push(feedUrl);
        return [await fetchFeedAt(feedUrl, fetchFeed)];
      }
    }
    const links = alternateLinks(res.body, res.url);
    checked.push(...links);
    const found = await candidatesAt(links, fetchFeed);
    if (found.length > 0) return found;
  }

  const origin = new URL(res?.kind === "fetched" ? res.url : url.toString()).origin;
  const hits: FeedCandidate[] = [];
  for (const path of usualPaths) {
    const candidateUrl = `${origin}${path}`;
    checked.push(candidateUrl);
    const candidate = await tryCandidate(candidateUrl, fetchFeed);
    if (candidate && !hits.some((h) => h.url === candidate.url)) hits.push(candidate);
    if (hits.length >= maxUsualHits) break;
  }
  if (hits.length > 0) return hits;

  const details: { checked: string[]; homepageUrl?: string } = { checked };
  if (url.pathname !== "/" || url.search) details.homepageUrl = `${origin}/`;
  throw new NotFoundError("feed_not_found", "No feed was found at this address", details);
}
