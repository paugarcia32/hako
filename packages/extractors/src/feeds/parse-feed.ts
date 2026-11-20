import { createHash } from "node:crypto";
import { ExternalError } from "@hako/errors";
import {
  type AtomFeed,
  type JsonFeed,
  type MediaNs,
  parseFeed as parseAnyFeed,
  type RdfFeed,
  type RssFeed,
} from "feedsmith";
import type { FeedKind } from "../models/feed-kind.js";
import type { ParsedFeed } from "../models/parsed-feed.js";
import type { ParsedFeedEntry } from "../models/parsed-feed-entry.js";
import { absoluteHttpUrl, parseDate } from "./feed-urls.js";
import { htmlToText, toSummary } from "./html-to-text.js";

type EntryDraft = Omit<ParsedFeedEntry, "guid" | "title"> & { id?: string; title?: string };

function notAFeed(url: string, cause?: unknown): ExternalError {
  return new ExternalError(
    "feed_invalid",
    "This address is not a feed",
    { url },
    { retryable: false, ...(cause !== undefined && { cause }) },
  );
}

function mediaThumbnail(media: MediaNs.ItemOrFeed | undefined): string | undefined {
  return (
    media?.thumbnails?.[0]?.url ??
    media?.groups?.flatMap((g) => g.thumbnails ?? [])[0]?.url ??
    media?.contents?.find((c) => c.medium === "image" || c.type?.startsWith("image/"))?.url
  );
}

function mediaDescription(media: MediaNs.ItemOrFeed | undefined): string | undefined {
  return media?.description?.value ?? media?.groups?.find((g) => g.description)?.description?.value;
}

function firstImage(html: string | undefined): string | undefined {
  return html?.match(/<img[^>]+src\s*=\s*["']([^"']+)["']/i)?.[1];
}

function atomLink(links: AtomFeed.Link<string>[] | undefined, rel = "alternate") {
  return links?.find((l) => (l.rel ?? "alternate") === rel)?.href;
}

function fromRss(item: RssFeed.Item<string>): EntryDraft {
  const html = item.content?.encoded ?? item.description;
  const draft: EntryDraft = {};
  const id = item.guid?.value;
  const author = item.dc?.creators?.[0] ?? item.authors?.[0]?.name;
  const summary = toSummary(item.description ?? item.content?.encoded);
  const image =
    mediaThumbnail(item.media) ??
    item.enclosures?.find((e) => e.type?.startsWith("image/"))?.url ??
    firstImage(html);
  const published = parseDate(item.pubDate ?? item.dc?.dates?.[0] ?? item.atom?.published);
  if (id) draft.id = id;
  if (item.title) draft.title = item.title;
  if (item.link) draft.url = item.link;
  else if (item.guid?.isPermaLink !== false && id) draft.url = id;
  if (author) draft.author = author;
  if (summary) draft.summary = summary;
  if (image) draft.imageUrl = image;
  if (published) draft.publishedAt = published;
  return draft;
}

function fromRdf(item: RdfFeed.Item<string>): EntryDraft {
  const draft: EntryDraft = {};
  const summary = toSummary(item.description);
  const author = item.dc?.creators?.[0];
  const published = parseDate(item.dc?.dates?.[0]);
  if (item.title) draft.title = item.title;
  if (item.link) draft.url = item.link;
  if (summary) draft.summary = summary;
  if (author) draft.author = author;
  if (published) draft.publishedAt = published;
  return draft;
}

function fromAtom(entry: AtomFeed.Entry<string>): EntryDraft {
  const draft: EntryDraft = {};
  const contentHtml = entry.content?.value;
  const summary =
    toSummary(entry.summary?.value) ??
    toSummary(mediaDescription(entry.media)) ??
    toSummary(contentHtml);
  const image = mediaThumbnail(entry.media) ?? firstImage(contentHtml);
  const url = atomLink(entry.links) ?? entry.links?.[0]?.href;
  const published = parseDate(entry.published ?? entry.updated);
  const author = entry.authors?.[0]?.name;
  if (entry.id) draft.id = entry.id;
  if (entry.title?.value) draft.title = entry.title.value;
  if (url) draft.url = url;
  if (author) draft.author = author;
  if (summary) draft.summary = summary;
  if (image) draft.imageUrl = image;
  if (published) draft.publishedAt = published;
  return draft;
}

function fromJson(item: JsonFeed.Item<string>): EntryDraft {
  const draft: EntryDraft = {};
  const summary = item.summary ?? toSummary(item.content_html) ?? item.content_text;
  const image = item.image ?? item.banner_image ?? firstImage(item.content_html);
  const published = parseDate(item.date_published ?? item.date_modified);
  const author = item.authors?.[0]?.name;
  if (item.id) draft.id = String(item.id);
  if (item.title) draft.title = item.title;
  if (item.url) draft.url = item.url;
  if (author) draft.author = author;
  if (summary) draft.summary = toSummary(summary) ?? summary;
  if (image) draft.imageUrl = image;
  if (published) draft.publishedAt = published;
  return draft;
}

function guidFor(draft: EntryDraft, url: string | undefined, title: string): string {
  if (draft.id?.trim()) return draft.id.trim();
  if (url) return url;
  return createHash("sha1")
    .update(`${title}\n${draft.publishedAt?.toISOString() ?? ""}`)
    .digest("hex");
}

function finish(draft: EntryDraft, base: string): ParsedFeedEntry | undefined {
  const url = absoluteHttpUrl(draft.url, base);
  const title = htmlToText(draft.title) ?? draft.summary?.slice(0, 120) ?? url;
  if (!title) return undefined;
  const entry: ParsedFeedEntry = { guid: guidFor(draft, url, title), title };
  const image = absoluteHttpUrl(draft.imageUrl, base);
  if (url) entry.url = url;
  if (draft.author) entry.author = draft.author;
  if (draft.summary) entry.summary = draft.summary;
  if (image) entry.imageUrl = image;
  if (draft.publishedAt) entry.publishedAt = draft.publishedAt;
  return entry;
}

function parseBody(body: string, contentType: string | undefined, url: string) {
  const trimmed = body.trimStart();
  const isJson = contentType?.includes("json") || trimmed.startsWith("{");
  try {
    return parseAnyFeed(isJson ? JSON.parse(trimmed) : body);
  } catch (err) {
    throw notAFeed(url, err);
  }
}

function isYoutube(feedUrl: string, siteUrl: string | undefined): boolean {
  const host = (u: string | undefined) => (u && URL.canParse(u) ? new URL(u).hostname : "");
  return [host(feedUrl), host(siteUrl)].some(
    (h) => h === "youtube.com" || h.endsWith(".youtube.com"),
  );
}

export function parseFeed(body: string, contentType: string | undefined, url: string): ParsedFeed {
  const parsed = parseBody(body, contentType, url);
  let kind: FeedKind;
  let title: string | undefined;
  let siteUrl: string | undefined;
  let description: string | undefined;
  let favicon: string | undefined;
  let drafts: EntryDraft[];

  switch (parsed.format) {
    case "rss": {
      const { feed } = parsed;
      kind = "rss";
      title = feed.title;
      siteUrl = feed.link;
      description = feed.description;
      favicon = feed.image?.url;
      drafts = (feed.items ?? []).map(fromRss);
      break;
    }
    case "rdf": {
      const { feed } = parsed;
      kind = "rss";
      title = feed.title;
      siteUrl = feed.link;
      description = feed.description;
      favicon = feed.image?.url;
      drafts = (feed.items ?? []).map(fromRdf);
      break;
    }
    case "atom": {
      const { feed } = parsed;
      kind = "atom";
      title = feed.title?.value;
      siteUrl = atomLink(feed.links);
      description = feed.subtitle?.value;
      favicon = feed.icon ?? feed.logo;
      drafts = (feed.entries ?? []).map(fromAtom);
      break;
    }
    case "json": {
      const { feed } = parsed;
      kind = "json";
      title = feed.title;
      siteUrl = feed.home_page_url;
      description = feed.description;
      favicon = feed.favicon ?? feed.icon;
      drafts = (feed.items ?? []).map(fromJson);
      break;
    }
  }

  const site = absoluteHttpUrl(siteUrl, url);
  if (isYoutube(url, site)) kind = "youtube";
  const result: ParsedFeed = {
    kind,
    title: htmlToText(title) ?? (site ? new URL(site).hostname : new URL(url).hostname),
    entries: drafts.flatMap((d) => finish(d, url) ?? []),
  };
  const text = htmlToText(description);
  const icon = absoluteHttpUrl(favicon, url);
  if (site) result.siteUrl = site;
  if (text) result.description = text;
  if (icon) result.faviconUrl = icon;
  return result;
}
