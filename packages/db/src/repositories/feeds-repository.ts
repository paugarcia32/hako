import { and, asc, eq, isNull, lte, max, type SQL, sql } from "drizzle-orm";
import type { DbExecutor } from "../models/db-executor.js";
import type { FeedPatch } from "../models/feed-patch.js";
import type { FeedRecord } from "../models/feed-record.js";
import type { FeedWithUnread } from "../models/feed-with-unread.js";
import type { FeedsRepository } from "../models/feeds-repository.js";
import type { LibraryScope } from "../models/library-scope.js";
import { feedEntries, feeds } from "../schema/feeds.js";
import { projects } from "../schema/items.js";
import { ownedBy, ownerOf, withOwner } from "./library-scope.js";

type FeedSelectRow = {
  feed: typeof feeds.$inferSelect;
  projectName: string | null;
  projectColor: string | null;
  projectIcon: string | null;
};

const feedWithProject = {
  feed: feeds,
  projectName: projects.name,
  projectColor: projects.color,
  projectIcon: projects.icon,
};

const unreadCount = sql<number>`(
  select count(*) from ${feedEntries}
  where ${feedEntries.feedId} = ${feeds.id}
    and ${feedEntries.readAt} is null
    and ${feedEntries.outcome} = 'none'
)`;

function toRecord({ feed, projectName, projectColor, projectIcon }: FeedSelectRow): FeedRecord {
  const record: FeedRecord = {
    id: feed.id,
    url: feed.url,
    kind: feed.kind,
    title: feed.title,
    destination: feed.destination,
    nextFetchAt: feed.nextFetchAt,
    consecutiveFailures: feed.consecutiveFailures,
    createdBy: feed.createdBy,
    createdAt: feed.createdAt,
    updatedAt: feed.updatedAt,
  };
  if (feed.siteUrl !== null) record.siteUrl = feed.siteUrl;
  if (feed.customTitle !== null) record.customTitle = feed.customTitle;
  if (feed.description !== null) record.description = feed.description;
  if (feed.faviconUrl !== null) record.faviconUrl = feed.faviconUrl;
  if (feed.destinationProjectId !== null) record.destinationProjectId = feed.destinationProjectId;
  if (feed.etag !== null) record.etag = feed.etag;
  if (feed.lastModified !== null) record.lastModified = feed.lastModified;
  if (feed.lastFetchedAt !== null) record.lastFetchedAt = feed.lastFetchedAt;
  if (feed.lastSuccessAt !== null) record.lastSuccessAt = feed.lastSuccessAt;
  if (feed.lastError !== null) record.lastError = feed.lastError;
  if (feed.destinationProjectId !== null && projectName !== null) {
    record.project = {
      id: feed.destinationProjectId,
      name: projectName,
      color: projectColor ?? "neutral",
      icon: projectIcon ?? "dot",
    };
  }
  return record;
}

function toColumns(patch: FeedPatch): Partial<typeof feeds.$inferInsert> {
  const columns: Partial<typeof feeds.$inferInsert> = {};
  for (const [key, value] of Object.entries(patch)) {
    Object.assign(columns, { [key]: value ?? null });
  }
  return columns;
}

export function createFeedsRepository(db: DbExecutor, scope: LibraryScope): FeedsRepository {
  const owned = ownedBy(scope, feeds.userId);
  const byId = (id: string) => withOwner(eq(feeds.id, id), scope, feeds.userId);

  function select(where: SQL | undefined) {
    return db
      .select(feedWithProject)
      .from(feeds)
      .leftJoin(
        projects,
        and(eq(feeds.destinationProjectId, projects.id), isNull(projects.deletedAt)),
      )
      .where(and(owned, where));
  }

  return {
    findById(id) {
      const row = select(eq(feeds.id, id)).get();
      return row && toRecord(row);
    },

    findByUrl(url) {
      const row = select(eq(feeds.url, url)).get();
      return row && toRecord(row);
    },

    list() {
      return db
        .select({ ...feedWithProject, unreadCount })
        .from(feeds)
        .leftJoin(
          projects,
          and(eq(feeds.destinationProjectId, projects.id), isNull(projects.deletedAt)),
        )
        .where(owned)
        .orderBy(asc(sql`lower(coalesce(${feeds.customTitle}, ${feeds.title}))`), asc(feeds.id))
        .all()
        .map((row): FeedWithUnread => ({ ...toRecord(row), unreadCount: row.unreadCount }));
    },

    insert(row) {
      db.insert(feeds)
        .values({ ...row, userId: ownerOf(scope) })
        .run();
    },

    update(id, patch) {
      db.update(feeds).set(toColumns(patch)).where(byId(id)).run();
    },

    delete(id) {
      db.delete(feeds).where(byId(id)).run();
    },

    listDueIds(now) {
      return db
        .select({ id: feeds.id })
        .from(feeds)
        .where(and(owned, lte(feeds.nextFetchAt, now)))
        .orderBy(asc(feeds.nextFetchAt))
        .all()
        .map((r) => r.id);
    },

    reschedule(intervalMs, now) {
      db.update(feeds)
        .set({
          nextFetchAt: sql`coalesce(${feeds.lastFetchedAt}, ${now.getTime()}) + ${intervalMs}`,
        })
        .where(and(owned, eq(feeds.consecutiveFailures, 0)))
        .run();
    },

    lastSuccessAt() {
      const row = db
        .select({ at: max(feeds.lastSuccessAt) })
        .from(feeds)
        .where(owned)
        .get();
      return row?.at ?? undefined;
    },
  };
}
