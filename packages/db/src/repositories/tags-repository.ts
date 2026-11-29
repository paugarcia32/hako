import { and, count, eq, inArray, max, sql } from "drizzle-orm";
import type { DbExecutor } from "../models/db-executor.js";
import type { LibraryScope } from "../models/library-scope.js";
import type { TagLink } from "../models/tag-link.js";
import type { TagRecord } from "../models/tag-record.js";
import type { TagWithStats } from "../models/tag-with-stats.js";
import type { TagsRepository } from "../models/tags-repository.js";
import { items, itemTags, tagDuplicateDismissals, tags } from "../schema/items.js";
import { tagNameKey } from "../tag-name-key.js";
import { inBatches, inIds } from "./in-ids.js";
import { ownedBy, ownerOf, withOwner } from "./library-scope.js";
import { liveItems, trashedItems } from "./live-items.js";

function toRecord(row: typeof tags.$inferSelect): TagRecord {
  const record: TagRecord = {
    id: row.id,
    name: row.name,
    createdBy: row.createdBy,
    status: row.status,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
  if (row.description !== null) record.description = row.description;
  return record;
}

function toRow(tag: TagRecord): Omit<typeof tags.$inferInsert, "userId"> {
  return {
    id: tag.id,
    name: tag.name,
    nameKey: tagNameKey(tag.name),
    description: tag.description ?? null,
    createdBy: tag.createdBy,
    status: tag.status,
    createdAt: tag.createdAt,
    updatedAt: tag.updatedAt,
  };
}

export function createTagsRepository(db: DbExecutor, scope: LibraryScope): TagsRepository {
  const owned = ownedBy(scope, tags.userId);
  const byId = (id: string) => withOwner(eq(tags.id, id), scope, tags.userId);
  const byIds = (ids: string[]) => withOwner(inArray(tags.id, ids), scope, tags.userId);
  const ownTagIds = db.select({ id: tags.id }).from(tags).where(owned);
  const allLinks = db
    .select({
      tagId: itemTags.tagId,
      total: count().as("total"),
      lastAt: max(itemTags.createdAt).as("last_at"),
    })
    .from(itemTags)
    .where(owned && inArray(itemTags.tagId, ownTagIds))
    .groupBy(itemTags.tagId)
    .as("all_links");
  const trashedLinks = db
    .select({
      tagId: sql<string>`${itemTags.tagId}`.as("trashed_tag_id"),
      total: count().as("trashed_total"),
      lastAt: max(itemTags.createdAt).as("trashed_last_at"),
    })
    .from(items)
    .innerJoin(itemTags, eq(itemTags.itemId, items.id))
    .where(withOwner(trashedItems, scope, items.userId))
    .groupBy(itemTags.tagId)
    .as("trashed_links");
  const liveLastAt = sql`(
    SELECT max(${itemTags.createdAt}) FROM ${itemTags}
    INNER JOIN ${items} ON ${items.id} = ${itemTags.itemId} AND ${liveItems}
    WHERE ${itemTags.tagId} = ${tags.id}
  )`;

  function selectWithStats() {
    return db
      .select({
        tag: tags,
        itemCount: sql<number>`coalesce(${allLinks.total}, 0) - coalesce(${trashedLinks.total}, 0)`,
        lastUsedAt: sql<number | null>`case
          when ${trashedLinks.lastAt} is null or ${trashedLinks.lastAt} < ${allLinks.lastAt}
          then ${allLinks.lastAt} else ${liveLastAt} end`,
      })
      .from(tags)
      .leftJoin(allLinks, eq(allLinks.tagId, tags.id))
      .leftJoin(trashedLinks, eq(trashedLinks.tagId, tags.id));
  }

  function withStats(row: {
    tag: typeof tags.$inferSelect;
    itemCount: number;
    lastUsedAt: number | null;
  }): TagWithStats {
    const record: TagWithStats = { ...toRecord(row.tag), itemCount: row.itemCount };
    if (row.lastUsedAt !== null) record.lastUsedAt = new Date(row.lastUsedAt);
    return record;
  }

  function insertLinks(id: string, links: TagLink[]) {
    if (links.length === 0) return;
    const existing = new Set(
      db
        .select({ id: items.id })
        .from(items)
        .where(
          withOwner(
            inIds(
              items.id,
              links.map((l) => l.itemId),
            ),
            scope,
            items.userId,
          ),
        )
        .all()
        .map((r) => r.id),
    );
    const rows = links
      .filter((l) => existing.has(l.itemId))
      .map((l) => ({ itemId: l.itemId, tagId: id, createdAt: l.createdAt }));
    for (const batch of inBatches(rows)) {
      db.insert(itemTags).values(batch).onConflictDoNothing().run();
    }
  }

  return {
    findById(id) {
      const row = db.select().from(tags).where(byId(id)).get();
      return row && toRecord(row);
    },

    findByIds(ids) {
      if (ids.length === 0) return [];
      return db.select().from(tags).where(byIds(ids)).all().map(toRecord);
    },

    findByNames(names) {
      if (names.length === 0) return [];
      return db
        .select()
        .from(tags)
        .where(and(owned, inArray(tags.nameKey, names.map(tagNameKey))))
        .all()
        .map(toRecord);
    },

    listWithStats() {
      return selectWithStats()
        .where(owned)
        .orderBy(tags.nameKey)
        .all()
        .map((row) => withStats(row));
    },

    findWithStats(id) {
      const row = selectWithStats().where(byId(id)).get();
      return row && withStats(row);
    },

    // Trashed items included: undoing a tag deletion links them all again.
    listItemIds(id) {
      return db
        .select({ itemId: itemTags.itemId })
        .from(itemTags)
        .where(eq(itemTags.tagId, id))
        .all()
        .map((r) => r.itemId);
    },

    listLinks(id) {
      return db
        .select({ itemId: itemTags.itemId, createdAt: itemTags.createdAt })
        .from(itemTags)
        .where(eq(itemTags.tagId, id))
        .orderBy(itemTags.itemId)
        .all();
    },

    liveItemIds(ids) {
      if (ids.length === 0) return [];
      return db
        .selectDistinct({ itemId: itemTags.itemId })
        .from(itemTags)
        .innerJoin(items, eq(items.id, itemTags.itemId))
        .where(and(liveItems, inArray(itemTags.tagId, ids)))
        .all()
        .map((r) => r.itemId);
    },

    insertLinks,

    addLinks(id, itemIds, createdAt) {
      insertLinks(
        id,
        itemIds.map((itemId) => ({ itemId, createdAt })),
      );
    },

    removeLinks(id, itemIds) {
      if (itemIds.length === 0) return;
      db.delete(itemTags)
        .where(and(eq(itemTags.tagId, id), inIds(itemTags.itemId, itemIds)))
        .run();
    },

    insert(tag) {
      db.insert(tags)
        .values({ ...toRow(tag), userId: ownerOf(scope) })
        .run();
    },

    save(tag) {
      const { id: _id, createdAt: _c, ...changes } = toRow(tag);
      db.update(tags).set(changes).where(byId(tag.id)).run();
    },

    setStatus(ids, status, updatedAt) {
      if (ids.length === 0) return;
      db.update(tags).set({ status, updatedAt }).where(byIds(ids)).run();
    },

    delete(id) {
      db.delete(tags).where(byId(id)).run();
    },

    listDismissals() {
      return db
        .select({ tagAId: tagDuplicateDismissals.tagAId, tagBId: tagDuplicateDismissals.tagBId })
        .from(tagDuplicateDismissals)
        .where(inArray(tagDuplicateDismissals.tagAId, ownTagIds))
        .all();
    },

    insertDismissal(dismissal, createdAt) {
      db.insert(tagDuplicateDismissals)
        .values({ ...dismissal, createdAt })
        .onConflictDoNothing()
        .run();
    },

    deleteDismissal({ tagAId, tagBId }) {
      db.delete(tagDuplicateDismissals)
        .where(
          and(eq(tagDuplicateDismissals.tagAId, tagAId), eq(tagDuplicateDismissals.tagBId, tagBId)),
        )
        .run();
    },
  };
}
