import type { ActivityData, FeedPatch, FeedRecord, FeedRow, Repositories } from "@hako/db";
import {
  buildOpml,
  discoverFeeds,
  type FeedCandidate,
  fetchFeedAt,
  parseOpml,
} from "@hako/extractors";
import { actorRef } from "../activity/actor-ref.js";
import { fieldChange } from "../activity/field-change.js";
import { recordActivity } from "../activity/record-activity.js";
import { assertCanDelete } from "../auth/assert-can-delete.js";
import { assertLevel } from "../auth/assert-level.js";
import { ConflictError, NotFoundError, ValidationError } from "../errors.js";
import { requireProjectId } from "../items/revise-item.js";
import { quote } from "../operations/quote.js";
import { withOperation } from "../operations/with-operation.js";
import { feedRefreshIntervalMs } from "../settings/feed-refresh.js";
import { refreshFeedJob } from "./feed-jobs.js";
import { feedDisplayTitle } from "./feed-rules.js";
import type { FeedService } from "./models/feed-service.js";
import type { FeedServiceDeps } from "./models/feed-service-deps.js";
import type { OpmlImport } from "./models/opml-import.js";
import { storeEntries } from "./store-entries.js";

const maxOpmlOutlines = 1000;

function feedNotFound(id: string) {
  return new NotFoundError("feed_not_found", "Feed not found", { id });
}

function feedExists(id: string) {
  return new ConflictError("feed_exists", "You already follow this feed", { id });
}

function withScheme(input: string): string {
  const raw = input.trim();
  return /^[a-z][a-z\d+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`;
}

function httpUrl(input: string): string | undefined {
  const raw = input.trim();
  if (!URL.canParse(raw)) return undefined;
  const url = new URL(raw);
  return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : undefined;
}

function isYoutubeUrl(url: string): boolean {
  const host = new URL(url).hostname;
  return host === "youtube.com" || host.endsWith(".youtube.com");
}

function requireFeed(repos: Pick<Repositories, "feeds">, id: string): FeedRecord {
  const feed = repos.feeds.findById(id);
  if (!feed) throw feedNotFound(id);
  return feed;
}

function assertNotFollowed(repos: Pick<Repositories, "feeds">, url: string, exceptId?: string) {
  const existing = repos.feeds.findByUrl(url);
  if (existing && existing.id !== exceptId) throw feedExists(existing.id);
}

function feedMetadata(candidate: FeedCandidate): FeedPatch {
  const { feed } = candidate;
  return {
    kind: feed.kind,
    title: feed.title,
    siteUrl: feed.siteUrl,
    description: feed.description,
    faviconUrl: feed.faviconUrl,
  };
}

export function createFeedService(deps: FeedServiceDeps): FeedService {
  const { store } = deps;

  function withUnread(id: string) {
    const feed = store.feeds.list().find((f) => f.id === id);
    if (!feed) throw feedNotFound(id);
    return feed;
  }

  return {
    async discover(actor, url) {
      assertLevel(actor, "add");
      const candidates = await discoverFeeds(url, deps.fetchFeed);
      return candidates.map((candidate) => {
        const existing = store.feeds.findByUrl(candidate.url);
        return existing ? { ...candidate, existingFeedId: existing.id } : candidate;
      });
    },

    list() {
      const feeds = store.feeds.list();
      const lastRefreshedAt = store.feeds.lastSuccessAt();
      return {
        feeds,
        unreadCount: feeds.reduce((sum, f) => sum + f.unreadCount, 0),
        ...(lastRefreshedAt && { lastRefreshedAt }),
      };
    },

    get(id) {
      return withUnread(id);
    },

    async subscribe(actor, input) {
      assertLevel(actor, "add");
      const url = withScheme(input.url);
      assertNotFollowed(store, url);
      if (input.destination === "project") {
        if (!input.projectId) {
          throw new ValidationError("project_required", "A project destination needs a project");
        }
        requireProjectId(store, input.projectId);
      }
      const candidate = await fetchFeedAt(url, deps.fetchFeed);

      const id = withOperation(
        deps,
        actor,
        `Subscribed to ${quote(input.customTitle ?? candidate.feed.title)}`,
        (op) => {
          const { repos } = op;
          assertNotFollowed(repos, candidate.url);
          const now = deps.now();
          const row: FeedRow = {
            id: deps.newId(),
            url: candidate.url,
            kind: candidate.feed.kind,
            title: candidate.feed.title,
            destination: input.destination,
            lastFetchedAt: now,
            lastSuccessAt: now,
            nextFetchAt: new Date(now.getTime() + feedRefreshIntervalMs(repos)),
            consecutiveFailures: 0,
            createdBy: actorRef(actor),
            createdAt: now,
            updatedAt: now,
          };
          const { siteUrl, description, faviconUrl } = candidate.feed;
          if (siteUrl) row.siteUrl = siteUrl;
          if (description) row.description = description;
          if (faviconUrl) row.faviconUrl = faviconUrl;
          if (candidate.etag) row.etag = candidate.etag;
          if (candidate.lastModified) row.lastModified = candidate.lastModified;
          if (input.customTitle) row.customTitle = input.customTitle;
          if (input.destination === "project" && input.projectId) {
            row.destinationProjectId = input.projectId;
          }
          repos.feeds.insert(row);
          storeEntries(repos, deps, row.id, candidate.feed.entries, true);
          recordActivity(op, {
            action: "feed.subscribed",
            targetType: "feed",
            targetId: row.id,
            data: { url: row.url, title: feedDisplayTitle(row) },
          });
          return row.id;
        },
      );
      return withUnread(id);
    },

    async update(actor, id, changes) {
      assertLevel(actor, "reorganize");
      const current = requireFeed(store, id);
      let newUrl: FeedCandidate | undefined;
      if (changes.url !== undefined && withScheme(changes.url) !== current.url) {
        const url = withScheme(changes.url);
        assertNotFollowed(store, url, id);
        newUrl = await fetchFeedAt(url, deps.fetchFeed);
      }
      if (changes.destination === "project") {
        if (!changes.projectId) {
          throw new ValidationError("project_required", "A project destination needs a project");
        }
        requireProjectId(store, changes.projectId);
      }

      withOperation(deps, actor, `Edited feed ${quote(feedDisplayTitle(current))}`, (op) => {
        const { repos } = op;
        const feed = requireFeed(repos, id);
        const now = deps.now();
        const patch: FeedPatch = {};
        const data: ActivityData = {};

        const customTitle = changes.clearCustomTitle ? undefined : changes.customTitle;
        if (
          (changes.clearCustomTitle || customTitle !== undefined) &&
          customTitle !== feed.customTitle
        ) {
          patch.customTitle = customTitle;
          data.customTitle = fieldChange(feed.customTitle, customTitle);
        }

        if (newUrl && newUrl.url !== feed.url) {
          assertNotFollowed(repos, newUrl.url, id);
          Object.assign(patch, feedMetadata(newUrl), {
            url: newUrl.url,
            etag: undefined,
            lastModified: undefined,
            consecutiveFailures: 0,
            lastError: undefined,
            nextFetchAt: now,
          });
          data.url = fieldChange(feed.url, newUrl.url);
          deps.enqueue(refreshFeedJob(id), repos.jobs);
        }

        if (changes.destination !== undefined) {
          const projectId = changes.destination === "project" ? changes.projectId : undefined;
          if (changes.destination !== feed.destination) {
            patch.destination = changes.destination;
            data.destination = fieldChange(feed.destination, changes.destination);
          }
          if (projectId !== feed.destinationProjectId) {
            patch.destinationProjectId = projectId;
            data.projectId = fieldChange(feed.destinationProjectId, projectId);
          }
        }

        if (Object.keys(data).length === 0) return;
        repos.feeds.update(id, { ...patch, updatedAt: now });
        recordActivity(op, { action: "feed.updated", targetType: "feed", targetId: id, data });
        const next = { ...feed, ...patch };
        if (data.destination || data.projectId) {
          op.setLabel(`Changed where ${quote(feedDisplayTitle(next))} saves new posts`);
        } else if (data.customTitle) {
          op.setLabel(`Renamed feed to ${quote(feedDisplayTitle(next))}`);
        }
      });
      return withUnread(id);
    },

    unsubscribe(actor, id) {
      assertLevel(actor, "reorganize");
      assertCanDelete(actor);
      withOperation(deps, actor, "Unsubscribed", (op) => {
        const feed = requireFeed(op.repos, id);
        op.setLabel(`Unsubscribed from ${quote(feedDisplayTitle(feed))}`);
        recordActivity(op, {
          action: "feed.unsubscribed",
          targetType: "feed",
          targetId: id,
          data: { url: feed.url, title: feedDisplayTitle(feed) },
        });
        op.repos.feeds.delete(id);
      });
    },

    refresh(actor, id) {
      assertLevel(actor, "reorganize");
      requireFeed(store, id);
      deps.enqueue(refreshFeedJob(id));
    },

    refreshAll(actor) {
      assertLevel(actor, "reorganize");
      const feeds = store.feeds.list();
      for (const feed of feeds) deps.enqueue(refreshFeedJob(feed.id));
      return feeds.length;
    },

    exportOpml() {
      return buildOpml(
        store.feeds.list().map((f) => ({
          url: f.url,
          title: feedDisplayTitle(f),
          ...(f.siteUrl && { siteUrl: f.siteUrl }),
        })),
        deps.now(),
      );
    },

    importOpml(actor, xml) {
      assertLevel(actor, "add");
      const outlines = parseOpml(xml);
      if (outlines.length > maxOpmlOutlines) {
        throw new ValidationError(
          "too_many_feeds",
          `An OPML file can list up to ${maxOpmlOutlines} feeds`,
          {
            max: maxOpmlOutlines,
            count: outlines.length,
          },
        );
      }

      return withOperation(deps, actor, "Imported feeds", (op): OpmlImport => {
        const { repos } = op;
        const now = deps.now();
        const result: OpmlImport = { added: 0, existing: 0, invalid: [] };
        const seen = new Set<string>();
        for (const outline of outlines) {
          const url = httpUrl(outline.url);
          if (!url) {
            result.invalid.push({ url: outline.url, reason: "invalid_url" });
            continue;
          }
          if (seen.has(url) || repos.feeds.findByUrl(url)) {
            result.existing += 1;
            continue;
          }
          seen.add(url);
          const row: FeedRow = {
            id: deps.newId(),
            url,
            kind: isYoutubeUrl(url) ? "youtube" : "rss",
            title: outline.title ?? new URL(url).hostname,
            destination: "feeds",
            nextFetchAt: now,
            consecutiveFailures: 0,
            createdBy: actorRef(actor),
            createdAt: now,
            updatedAt: now,
          };
          if (outline.siteUrl && httpUrl(outline.siteUrl)) row.siteUrl = outline.siteUrl;
          repos.feeds.insert(row);
          deps.enqueue(refreshFeedJob(row.id), repos.jobs);
          recordActivity(op, {
            action: "feed.subscribed",
            targetType: "feed",
            targetId: row.id,
            data: { url, title: row.title },
          });
          result.added += 1;
        }
        op.setLabel(`Imported ${result.added} ${result.added === 1 ? "feed" : "feeds"}`);
        return result;
      });
    },
  };
}
