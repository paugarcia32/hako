import type { FeedPatch } from "@hako/db";
import { parseFeed } from "@hako/extractors";
import type { JobHandler } from "@hako/jobs";
import { RefreshFeedPayload } from "@hako/schemas";
import { ValidationError } from "../errors.js";
import { withOperation } from "../operations/with-operation.js";
import { feedRefreshIntervalMs } from "../settings/feed-refresh.js";
import { backoffMs, effectiveDestination, feedDisplayTitle } from "./feed-rules.js";
import type { RefreshFeedHandlerDeps } from "./models/refresh-feed-handler-deps.js";
import { saveEntries } from "./save-entries.js";
import { storeEntries } from "./store-entries.js";

const htmlTypes = new Set(["text/html", "application/xhtml+xml"]);

export function createRefreshFeedHandler(
  deps: RefreshFeedHandlerDeps,
): JobHandler<RefreshFeedPayload> {
  const { store } = deps;

  return {
    payload: RefreshFeedPayload,
    visibility: "internal",

    async run({ feedId }, { log }) {
      const feed = store.feeds.findById(feedId);
      if (!feed) {
        log.debug({ feedId }, "feed unsubscribed, not refreshed");
        return;
      }

      const res = await deps.fetchFeed(feed.url, {
        ...(feed.etag && { etag: feed.etag }),
        ...(feed.lastModified && { lastModified: feed.lastModified }),
      });
      const now = deps.now();
      const healthy: FeedPatch = {
        lastFetchedAt: now,
        lastSuccessAt: now,
        consecutiveFailures: 0,
        lastError: undefined,
        nextFetchAt: new Date(now.getTime() + feedRefreshIntervalMs(store)),
        updatedAt: now,
      };

      if (res.kind === "not_modified") {
        store.transaction((repos) => {
          if (!repos.feeds.findById(feedId)) return;
          // The entries of the last document are still in the feed.
          if (feed.lastSuccessAt) repos.feedEntries.markSeenSince(feedId, feed.lastSuccessAt, now);
          repos.feeds.update(feedId, healthy);
        });
        log.debug({ feedId }, "feed not modified");
        return;
      }
      if (res.contentType && htmlTypes.has(res.contentType)) {
        throw new ValidationError("not_a_feed", "This address is not a feed any more", {
          url: feed.url,
        });
      }
      const parsed = parseFeed(res.body, res.contentType, res.url);
      const initial = feed.lastSuccessAt === undefined;
      const movedTo =
        res.redirectedPermanently && res.url !== feed.url && !store.feeds.findByUrl(res.url)
          ? res.url
          : undefined;

      const autoSaved = withOperation(
        deps,
        { kind: "feed", id: feedId },
        `Saved new posts from ${feedDisplayTitle(feed)}`,
        (op) => {
          const { repos } = op;
          const current = repos.feeds.findById(feedId);
          if (!current) return 0;
          const { inserted } = storeEntries(repos, deps, feedId, parsed.entries, initial);
          const patch: FeedPatch = {
            ...healthy,
            kind: parsed.kind,
            title: parsed.title,
            siteUrl: parsed.siteUrl,
            description: parsed.description,
            faviconUrl: parsed.faviconUrl,
            etag: res.etag,
            lastModified: res.lastModified,
          };
          if (movedTo && !repos.feeds.findByUrl(movedTo)) patch.url = movedTo;
          repos.feeds.update(feedId, patch);

          // The first fetch of an imported feed is its backlog, not new posts.
          const destination = effectiveDestination(current);
          const toSave = inserted.filter((e) => e.url);
          if (initial || destination === "feeds" || toSave.length === 0) return 0;
          const projectId = destination === "project" ? current.project?.id : undefined;
          saveEntries(op, deps.enqueue, toSave, projectId);
          return toSave.length;
        },
      );
      log.info(
        { feedId, entries: parsed.entries.length, autoSaved, ...(movedTo && { movedTo }) },
        "feed refreshed",
      );
    },

    onFailed({ feedId }, failure, repos, { log }) {
      const feed = repos.feeds.findById(feedId);
      if (!feed) return;
      const now = deps.now();
      const failures = feed.consecutiveFailures + 1;
      repos.feeds.update(feedId, {
        lastFetchedAt: now,
        consecutiveFailures: failures,
        lastError: failure.code,
        nextFetchAt: new Date(now.getTime() + backoffMs(feedRefreshIntervalMs(repos), failures)),
        updatedAt: now,
      });
      log.warn({ feedId, code: failure.code, failures }, "feed refresh failed");
    },
  };
}
