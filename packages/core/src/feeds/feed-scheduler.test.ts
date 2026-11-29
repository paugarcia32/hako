import { createJobRunner } from "@hako/jobs";
import { pino } from "pino";
import { describe, expect, it } from "vitest";
import { createSettingsService } from "../settings/settings-service.js";
import {
  createFeedServer,
  createTestRuntime,
  posts,
  rssResponse,
  testJobContext,
  user,
} from "../testing/index.js";
import { refreshFeedJobType, scheduleFeedRefreshJobType } from "./feed-jobs.js";
import { createFeedService } from "./feed-service.js";
import { createPurgeFeedEntriesHandler } from "./purge-feed-entries-handler.js";
import { createScheduleFeedRefreshHandler } from "./schedule-feed-refresh-handler.js";

const log = pino({ level: "silent" });
const { ctx } = testJobContext(log);
const hour = 60 * 60 * 1000;
const feedUrl = "https://blog.example.com/feed.xml";

async function setup() {
  const runtime = createTestRuntime();
  const runner = createJobRunner({
    stores: runtime.stores,
    log,
    now: runtime.now,
    newId: runtime.newId,
  });
  const server = createFeedServer();
  const deps = {
    ...runtime,
    enqueue: runner.enqueueFor(runtime.userId),
    fetchFeed: server.fetchFeed,
  };
  const feeds = createFeedService(deps);
  server.routes.set(feedUrl, rssResponse(feedUrl, "Blog", posts(2)));
  const feed = await feeds.subscribe(user, { url: feedUrl, destination: "feeds" });
  const scheduler = createScheduleFeedRefreshHandler(deps);
  const queuedRefreshes = () =>
    runtime.db.$client
      .prepare("SELECT id FROM jobs WHERE type = ? AND status = 'queued'")
      .all(refreshFeedJobType);
  return { runtime, feeds, feed, scheduler, queuedRefreshes };
}

describe("schedule_feed_refresh", () => {
  it("enqueues due feeds once, however often it runs", async () => {
    const { runtime, scheduler, queuedRefreshes } = await setup();

    await scheduler.run({}, ctx);
    expect(queuedRefreshes()).toHaveLength(0);

    runtime.advance(hour);
    await scheduler.run({}, ctx);
    await scheduler.run({}, ctx);

    expect(queuedRefreshes()).toHaveLength(1);
  });

  it("reschedules itself five minutes later", async () => {
    const { runtime, scheduler } = await setup();

    expect(scheduler.next?.({}, ctx)).toMatchObject({
      type: scheduleFeedRefreshJobType,
      runAt: new Date(runtime.now().getTime() + 5 * 60 * 1000),
    });
  });

  it("uses the new interval as soon as it changes", async () => {
    const { runtime, scheduler, queuedRefreshes } = await setup();
    createSettingsService(runtime).update(user, { feedRefreshMinutes: 15 });

    runtime.advance(15 * 60 * 1000);
    await scheduler.run({}, ctx);

    expect(queuedRefreshes()).toHaveLength(1);
  });

  it("lets a manual refresh ignore the backoff", async () => {
    const { runtime, feeds, feed, queuedRefreshes } = await setup();
    runtime.store.feeds.update(feed.id, {
      consecutiveFailures: 5,
      nextFetchAt: new Date(runtime.now().getTime() + 24 * hour),
    });

    feeds.refresh(user, feed.id);

    expect(queuedRefreshes()).toHaveLength(1);
  });
});

describe("purge_feed_entries", () => {
  it("purges entries read more than 30 days ago that left the feed", async () => {
    const { runtime, feed } = await setup();
    const [entry] = runtime.store.feedEntries.list({ view: "all", limit: 1 }).entries;
    runtime.store.feedEntries.setRead([entry?.id ?? ""], runtime.now());
    runtime.advance(31 * 24 * hour);
    runtime.store.feeds.update(feed.id, { lastSuccessAt: runtime.now() });

    await createPurgeFeedEntriesHandler(runtime).run({}, ctx);

    expect(runtime.store.feedEntries.findById(entry?.id ?? "")).toBeUndefined();
    expect(runtime.store.feedEntries.countUnread()).toBe(1);
  });
});
