import { sql } from "drizzle-orm";
import { check, index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import { feedDestinations } from "../models/feed-destination.js";
import { feedEntryOutcomes } from "../models/feed-entry-outcome.js";
import { feedKinds } from "../models/feed-kind.js";
import { isActorRef } from "./actor-ref-check.js";
import { items, projects } from "./items.js";
import { oneOf } from "./one-of.js";
import { ownerColumn } from "./owner-column.js";

const timestamp = (name: string) => integer(name, { mode: "timestamp_ms" });

export const feeds = sqliteTable(
  "feeds",
  {
    id: text("id").primaryKey(),
    userId: ownerColumn(),
    url: text("url").notNull(),
    siteUrl: text("site_url"),
    kind: text("kind", { enum: feedKinds }).notNull(),
    title: text("title").notNull(),
    customTitle: text("custom_title"),
    description: text("description"),
    faviconUrl: text("favicon_url"),
    destination: text("destination", { enum: feedDestinations }).notNull().default("feeds"),
    destinationProjectId: text("destination_project_id").references(() => projects.id, {
      onDelete: "set null",
    }),
    etag: text("etag"),
    lastModified: text("last_modified"),
    lastFetchedAt: timestamp("last_fetched_at"),
    lastSuccessAt: timestamp("last_success_at"),
    nextFetchAt: timestamp("next_fetch_at").notNull(),
    consecutiveFailures: integer("consecutive_failures").notNull().default(0),
    lastError: text("last_error"),
    createdBy: text("created_by").notNull(),
    createdAt: timestamp("created_at").notNull(),
    updatedAt: timestamp("updated_at").notNull(),
  },
  (t) => [
    uniqueIndex("feeds_user_url_unique").on(t.userId, t.url),
    index("feeds_user_next_fetch_idx").on(t.userId, t.nextFetchAt),
    index("feeds_destination_project_idx").on(t.destinationProjectId),
    check("feeds_kind_check", oneOf(t.kind, feedKinds)),
    check("feeds_destination_check", oneOf(t.destination, feedDestinations)),
    // One way only: purging the project sets `destination_project_id` to null (see feed-rules).
    check(
      "feeds_destination_project_check",
      sql`${t.destinationProjectId} IS NULL OR ${t.destination} = 'project'`,
    ),
    check("feeds_created_by_check", isActorRef(t.createdBy)),
  ],
);

export const feedEntries = sqliteTable(
  "feed_entries",
  {
    id: text("id").primaryKey(),
    feedId: text("feed_id")
      .notNull()
      .references(() => feeds.id, { onDelete: "cascade" }),
    guid: text("guid").notNull(),
    url: text("url"),
    urlNormalized: text("url_normalized"),
    title: text("title").notNull(),
    author: text("author"),
    summaryMd: text("summary_md"),
    imageUrl: text("image_url"),
    publishedAt: timestamp("published_at").notNull(),
    fetchedAt: timestamp("fetched_at").notNull(),
    readAt: timestamp("read_at"),
    outcome: text("outcome", { enum: feedEntryOutcomes }).notNull().default("none"),
    outcomeAt: timestamp("outcome_at"),
    itemId: text("item_id").references(() => items.id, { onDelete: "set null" }),
    lastSeenAt: timestamp("last_seen_at").notNull(),
  },
  (t) => [
    uniqueIndex("feed_entries_feed_guid_unique").on(t.feedId, t.guid),
    index("feed_entries_feed_outcome_read_idx").on(t.feedId, t.outcome, t.readAt),
    index("feed_entries_published_idx").on(t.publishedAt, t.id),
    index("feed_entries_feed_published_idx").on(t.feedId, t.publishedAt, t.id),
    index("feed_entries_item_idx").on(t.itemId),
    check("feed_entries_outcome_check", oneOf(t.outcome, feedEntryOutcomes)),
    check("feed_entries_outcome_at_check", sql`(${t.outcome} = 'none') = (${t.outcomeAt} IS NULL)`),
  ],
);
