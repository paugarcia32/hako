import {
  effectiveDestination,
  type FeedDiscovery,
  type FeedEntryList,
  type FeedList,
  feedDisplayTitle,
  isFailing,
  type SavedFeedEntry,
} from "@hako/core/feeds";
import type { FeedEntryRecord, FeedWithUnread } from "@hako/db";
import type {
  DiscoveredFeed,
  Feed,
  FeedEntry,
  FeedEntryListResponse,
  FeedListResponse,
  SavedEntry,
} from "@hako/schemas";
import { toProjectRef } from "./project-ref.js";

const latestEntries = 3;

export function toFeed(feed: FeedWithUnread): Feed {
  const destination = effectiveDestination(feed);
  const dto: Feed = {
    id: feed.id,
    url: feed.url,
    kind: feed.kind,
    title: feedDisplayTitle(feed),
    feedTitle: feed.title,
    destination,
    unreadCount: feed.unreadCount,
    failing: isFailing(feed),
    consecutiveFailures: feed.consecutiveFailures,
    nextFetchAt: feed.nextFetchAt.toISOString(),
    createdAt: feed.createdAt.toISOString(),
  };
  if (feed.siteUrl) dto.siteUrl = feed.siteUrl;
  if (feed.customTitle) dto.customTitle = feed.customTitle;
  if (feed.description) dto.description = feed.description;
  if (feed.faviconUrl) dto.faviconUrl = feed.faviconUrl;
  if (destination === "project" && feed.project) dto.project = toProjectRef(feed.project);
  if (feed.lastError) dto.lastError = feed.lastError;
  if (feed.lastFetchedAt) dto.lastFetchedAt = feed.lastFetchedAt.toISOString();
  if (feed.lastSuccessAt) dto.lastSuccessAt = feed.lastSuccessAt.toISOString();
  return dto;
}

export function toFeedList(list: FeedList): FeedListResponse {
  const body: FeedListResponse = { feeds: list.feeds.map(toFeed), unreadCount: list.unreadCount };
  if (list.lastRefreshedAt) body.lastRefreshedAt = list.lastRefreshedAt.toISOString();
  return body;
}

export function toDiscoveredFeed(found: FeedDiscovery): DiscoveredFeed {
  const { feed } = found;
  const dto: DiscoveredFeed = {
    url: found.url,
    title: feed.title,
    kind: feed.kind,
    entryCountPerMonth: found.entryCountPerMonth,
    latest: feed.entries.slice(0, latestEntries).map((e) => ({
      title: e.title,
      ...(e.url && { url: e.url }),
      ...(e.publishedAt && { publishedAt: e.publishedAt.toISOString() }),
    })),
  };
  if (feed.siteUrl) dto.siteUrl = feed.siteUrl;
  if (feed.faviconUrl) dto.faviconUrl = feed.faviconUrl;
  if (found.lastEntryAt) dto.lastEntryAt = found.lastEntryAt.toISOString();
  if (found.existingFeedId) dto.existingFeedId = found.existingFeedId;
  return dto;
}

export function toFeedEntry(entry: FeedEntryRecord): FeedEntry {
  const dto: FeedEntry = {
    id: entry.id,
    feed: { id: entry.feed.id, title: entry.feed.title, kind: entry.feed.kind },
    title: entry.title,
    publishedAt: entry.publishedAt.toISOString(),
    fetchedAt: entry.fetchedAt.toISOString(),
    outcome: entry.outcome,
  };
  if (entry.feed.faviconUrl) dto.feed.faviconUrl = entry.feed.faviconUrl;
  if (entry.url) dto.url = entry.url;
  if (entry.author) dto.author = entry.author;
  if (entry.summaryMd) dto.summary = entry.summaryMd;
  if (entry.imageUrl) dto.imageUrl = entry.imageUrl;
  if (entry.readAt) dto.readAt = entry.readAt.toISOString();
  if (entry.item) {
    dto.item = { id: entry.item.id, state: entry.item.trashed ? "trashed" : "live" };
    if (entry.item.project) dto.item.project = toProjectRef(entry.item.project);
  }
  return dto;
}

export function toFeedEntryList(list: FeedEntryList): FeedEntryListResponse {
  const body: FeedEntryListResponse = { entries: list.entries.map(toFeedEntry) };
  if (list.nextCursor) body.nextCursor = list.nextCursor;
  return body;
}

export function toSavedEntry(saved: SavedFeedEntry): SavedEntry {
  return { entry: toFeedEntry(saved.entry), result: saved.result };
}
