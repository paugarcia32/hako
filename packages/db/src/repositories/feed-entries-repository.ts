import {
  and,
  desc,
  eq,
  gte,
  inArray,
  isNotNull,
  isNull,
  lt,
  lte,
  ne,
  or,
  type SQL,
  sql,
} from "drizzle-orm";
import type { DbExecutor } from "../models/db-executor.js";
import type { FeedEntriesRepository } from "../models/feed-entries-repository.js";
import type { FeedEntryListQuery } from "../models/feed-entry-list-query.js";
import type { FeedEntryRecord } from "../models/feed-entry-record.js";
import type { FeedEntryState } from "../models/feed-entry-state.js";
import type { LibraryScope } from "../models/library-scope.js";
import { feedEntries, feeds } from "../schema/feeds.js";
import { items, projects } from "../schema/items.js";
import { inIds } from "./in-ids.js";
import { ownedBy } from "./library-scope.js";
import { olderThan } from "./older-than.js";

const entryColumns = {
  entry: feedEntries,
  feedTitle: sql<string>`coalesce(${feeds.customTitle}, ${feeds.title})`,
  feedKind: feeds.kind,
  feedFavicon: feeds.faviconUrl,
  itemDeletedAt: items.deletedAt,
  itemProjectId: items.projectId,
  projectName: projects.name,
  projectColor: projects.color,
  projectIcon: projects.icon,
};

type EntrySelectRow = {
  entry: typeof feedEntries.$inferSelect;
  feedTitle: string;
  feedKind: typeof feeds.$inferSelect.kind;
  feedFavicon: string | null;
  itemDeletedAt: Date | null;
  itemProjectId: string | null;
  projectName: string | null;
  projectColor: string | null;
  projectIcon: string | null;
};

const isUnread = and(isNull(feedEntries.readAt), eq(feedEntries.outcome, "none"));

function viewCondition(view: FeedEntryListQuery["view"]): SQL | undefined {
  switch (view) {
    case "unread":
      return isUnread;
    case "all":
      return ne(feedEntries.outcome, "dismissed");
    case "dismissed":
      return eq(feedEntries.outcome, "dismissed");
  }
}

function toRecord(row: EntrySelectRow): FeedEntryRecord {
  const { entry } = row;
  const record: FeedEntryRecord = {
    id: entry.id,
    feedId: entry.feedId,
    feed: { id: entry.feedId, title: row.feedTitle, kind: row.feedKind },
    guid: entry.guid,
    title: entry.title,
    publishedAt: entry.publishedAt,
    fetchedAt: entry.fetchedAt,
    outcome: entry.outcome,
    lastSeenAt: entry.lastSeenAt,
  };
  if (row.feedFavicon !== null) record.feed.faviconUrl = row.feedFavicon;
  if (entry.url !== null) record.url = entry.url;
  if (entry.urlNormalized !== null) record.urlNormalized = entry.urlNormalized;
  if (entry.author !== null) record.author = entry.author;
  if (entry.summaryMd !== null) record.summaryMd = entry.summaryMd;
  if (entry.imageUrl !== null) record.imageUrl = entry.imageUrl;
  if (entry.readAt !== null) record.readAt = entry.readAt;
  if (entry.outcomeAt !== null) record.outcomeAt = entry.outcomeAt;
  if (entry.itemId !== null) {
    record.itemId = entry.itemId;
    record.item = { id: entry.itemId, trashed: row.itemDeletedAt !== null };
    if (row.itemProjectId !== null && row.projectName !== null) {
      record.item.project = {
        id: row.itemProjectId,
        name: row.projectName,
        color: row.projectColor ?? "neutral",
        icon: row.projectIcon ?? "dot",
      };
    }
  }
  return record;
}

function toState(entry: typeof feedEntries.$inferSelect): FeedEntryState {
  const state: FeedEntryState = { id: entry.id, outcome: entry.outcome };
  if (entry.readAt !== null) state.readAt = entry.readAt;
  if (entry.outcomeAt !== null) state.outcomeAt = entry.outcomeAt;
  if (entry.itemId !== null) state.itemId = entry.itemId;
  return state;
}

export function createFeedEntriesRepository(
  db: DbExecutor,
  scope: LibraryScope,
): FeedEntriesRepository {
  const ownFeed = ownedBy(scope, feeds.userId);
  const owned =
    scope.kind === "user"
      ? inArray(feedEntries.feedId, db.select({ id: feeds.id }).from(feeds).where(ownFeed))
      : undefined;

  function select(where: SQL | undefined) {
    return db
      .select(entryColumns)
      .from(feedEntries)
      .innerJoin(feeds, eq(feedEntries.feedId, feeds.id))
      .leftJoin(items, eq(feedEntries.itemId, items.id))
      .leftJoin(projects, eq(items.projectId, projects.id))
      .where(and(ownFeed, where));
  }

  return {
    findById(id) {
      const row = select(eq(feedEntries.id, id)).get();
      return row && toRecord(row);
    },

    findByIds(ids) {
      if (ids.length === 0) return [];
      return select(inArray(feedEntries.id, ids)).all().map(toRecord);
    },

    findIdsByGuid(feedId, guids) {
      const found = new Map<string, string>();
      if (guids.length === 0) return found;
      const rows = db
        .select({ id: feedEntries.id, guid: feedEntries.guid })
        .from(feedEntries)
        .where(and(owned, eq(feedEntries.feedId, feedId), inArray(feedEntries.guid, guids)))
        .all();
      for (const row of rows) found.set(row.guid, row.id);
      return found;
    },

    list(query) {
      const conditions: (SQL | undefined)[] = [viewCondition(query.view)];
      if (query.feedId) conditions.push(eq(feedEntries.feedId, query.feedId));
      conditions.push(olderThan(feedEntries.publishedAt, feedEntries.id, query.after));
      const rows = select(and(...conditions))
        .orderBy(desc(feedEntries.publishedAt), desc(feedEntries.id))
        .limit(query.limit + 1)
        .all();
      const page = rows.slice(0, query.limit).map(toRecord);
      const last = page.at(-1);
      return rows.length > query.limit && last
        ? { entries: page, next: { at: last.publishedAt, id: last.id } }
        : { entries: page };
    },

    insert(rows) {
      if (rows.length === 0) return;
      db.insert(feedEntries).values(rows).run();
    },

    updateContent(id, content, seenAt) {
      db.update(feedEntries)
        .set({
          url: content.url ?? null,
          urlNormalized: content.urlNormalized ?? null,
          title: content.title,
          author: content.author ?? null,
          summaryMd: content.summaryMd ?? null,
          imageUrl: content.imageUrl ?? null,
          lastSeenAt: seenAt,
        })
        .where(and(owned, eq(feedEntries.id, id)))
        .run();
    },

    markSeenSince(feedId, since, seenAt) {
      db.update(feedEntries)
        .set({ lastSeenAt: seenAt })
        .where(and(owned, eq(feedEntries.feedId, feedId), gte(feedEntries.lastSeenAt, since)))
        .run();
    },

    states(ids) {
      if (ids.length === 0) return [];
      return db
        .select()
        .from(feedEntries)
        .where(and(owned, inArray(feedEntries.id, ids)))
        .all()
        .map(toState);
    },

    restoreStates(states) {
      for (const state of states) {
        db.update(feedEntries)
          .set({
            readAt: state.readAt ?? null,
            outcome: state.outcome,
            outcomeAt: state.outcomeAt ?? null,
            itemId: state.itemId ?? null,
          })
          .where(and(owned, eq(feedEntries.id, state.id)))
          .run();
      }
    },

    setRead(ids, readAt) {
      if (ids.length === 0) return [];
      return db
        .update(feedEntries)
        .set({ readAt: readAt ?? null })
        .where(
          and(
            owned,
            inArray(feedEntries.id, ids),
            readAt ? isNull(feedEntries.readAt) : isNotNull(feedEntries.readAt),
          ),
        )
        .returning({ id: feedEntries.id })
        .all()
        .map((r) => r.id);
    },

    markAllRead(feedId, before, readAt) {
      return db
        .update(feedEntries)
        .set({ readAt })
        .where(
          and(
            owned,
            isUnread,
            lte(feedEntries.fetchedAt, before),
            feedId ? eq(feedEntries.feedId, feedId) : undefined,
          ),
        )
        .returning({ id: feedEntries.id })
        .all()
        .map((r) => r.id);
    },

    setOutcome(ids, outcome, at, itemId) {
      if (ids.length === 0) return;
      db.update(feedEntries)
        .set({
          outcome,
          outcomeAt: at,
          ...(itemId !== undefined && { itemId }),
          readAt: sql`coalesce(${feedEntries.readAt}, ${at.getTime()})`,
        })
        .where(and(owned, inArray(feedEntries.id, ids)))
        .run();
    },

    resetForItems(itemIds) {
      if (itemIds.length === 0) return;
      db.update(feedEntries)
        .set({ outcome: "none", outcomeAt: null })
        .where(and(owned, inIds(feedEntries.itemId, itemIds), eq(feedEntries.outcome, "saved")))
        .run();
      db.update(feedEntries)
        .set({ itemId: null })
        .where(and(owned, inIds(feedEntries.itemId, itemIds)))
        .run();
    },

    purgeOld(cutoff) {
      return db
        .delete(feedEntries)
        .where(
          and(
            owned,
            or(ne(feedEntries.outcome, "none"), isNotNull(feedEntries.readAt)),
            lt(sql`coalesce(${feedEntries.outcomeAt}, ${feedEntries.readAt})`, cutoff.getTime()),
            sql`${feedEntries.lastSeenAt} < (select ${feeds.lastSuccessAt} from ${feeds} where ${feeds.id} = ${feedEntries.feedId})`,
          ),
        )
        .run().changes;
    },

    countUnread() {
      return (
        db.select({ n: sql<number>`count(*)` }).from(feedEntries).where(and(owned, isUnread)).get()
          ?.n ?? 0
      );
    },
  };
}
