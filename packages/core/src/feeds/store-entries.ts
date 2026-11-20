import type { FeedEntryContent, FeedEntryRow, Repositories } from "@hako/db";
import type { ParsedFeedEntry } from "@hako/extractors";
import type { RuntimeDeps } from "../common/models/runtime-deps.js";
import { AppError } from "../errors.js";
import { normalizeUrl } from "../items/normalize-url.js";
import { initialUnreadEntries } from "./feed-rules.js";
import type { StoredEntries } from "./models/stored-entries.js";

function normalizedOrUndefined(url: string | undefined): string | undefined {
  if (!url) return undefined;
  try {
    return normalizeUrl(url);
  } catch (err) {
    // An entry link we can't normalize is still shown; it just can't be matched to an item.
    if (err instanceof AppError) return undefined;
    throw err;
  }
}

function toContent(entry: ParsedFeedEntry): FeedEntryContent {
  const content: FeedEntryContent = { title: entry.title };
  const normalized = normalizedOrUndefined(entry.url);
  if (entry.url) content.url = entry.url;
  if (normalized) content.urlNormalized = normalized;
  if (entry.author) content.author = entry.author;
  if (entry.summary) content.summaryMd = entry.summary;
  if (entry.imageUrl) content.imageUrl = entry.imageUrl;
  return content;
}

// Upserts the entries of a fetched document. Existing entries only get their content and
// `last_seen_at` refreshed; read state and outcome are never touched. On a feed's first
// fetch only the most recent entries start unread.
export function storeEntries(
  repos: Repositories,
  runtime: RuntimeDeps,
  feedId: string,
  entries: ParsedFeedEntry[],
  initial: boolean,
): StoredEntries {
  const now = runtime.now();
  const unique = [...new Map(entries.map((e) => [e.guid, e])).values()];
  const known = repos.feedEntries.findIdsByGuid(
    feedId,
    unique.map((e) => e.guid),
  );

  const fresh: FeedEntryRow[] = [];
  for (const entry of unique) {
    const id = known.get(entry.guid);
    if (id) {
      repos.feedEntries.updateContent(id, toContent(entry), now);
      continue;
    }
    fresh.push({
      ...toContent(entry),
      id: runtime.newId(),
      feedId,
      guid: entry.guid,
      publishedAt: entry.publishedAt ?? now,
      fetchedAt: now,
      outcome: "none",
      lastSeenAt: now,
    });
  }

  if (initial) {
    const newestFirst = [...fresh].sort(
      (a, b) => b.publishedAt.getTime() - a.publishedAt.getTime(),
    );
    for (const row of newestFirst.slice(initialUnreadEntries)) row.readAt = now;
  }
  repos.feedEntries.insert(fresh);
  return { inserted: fresh, updated: unique.length - fresh.length };
}
