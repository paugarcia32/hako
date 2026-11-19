import { and, asc, count, eq, inArray, sql } from "drizzle-orm";
import type { DbExecutor } from "../models/db-executor.js";
import type { TagRecord } from "../models/tag-record.js";
import type { TagsRepository } from "../models/tags-repository.js";
import { items, itemTags, tags } from "../schema/items.js";
import { liveItems } from "./live-items.js";

function toRecord(row: typeof tags.$inferSelect): TagRecord {
  const record: TagRecord = { id: row.id, name: row.name, createdAt: row.createdAt };
  if (row.description !== null) record.description = row.description;
  return record;
}

export function createTagsRepository(db: DbExecutor): TagsRepository {
  return {
    findById(id) {
      const row = db.select().from(tags).where(eq(tags.id, id)).get();
      return row && toRecord(row);
    },

    findByNames(names) {
      if (names.length === 0) return [];
      return db.select().from(tags).where(inArray(tags.name, names)).all().map(toRecord);
    },

    listWithCounts() {
      return db
        .select({ tag: tags, itemCount: count(items.id) })
        .from(tags)
        .leftJoin(itemTags, eq(itemTags.tagId, tags.id))
        .leftJoin(items, and(eq(items.id, itemTags.itemId), liveItems))
        .groupBy(tags.id)
        .orderBy(asc(tags.name))
        .all()
        .map(({ tag, itemCount }) => ({ ...toRecord(tag), itemCount }));
    },

    countItems(id) {
      return (
        db
          .select({ n: count() })
          .from(itemTags)
          .innerJoin(items, eq(items.id, itemTags.itemId))
          .where(and(liveItems, eq(itemTags.tagId, id)))
          .get()?.n ?? 0
      );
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

    addLinks(id, itemIds, createdAt) {
      if (itemIds.length === 0) return;
      db.insert(itemTags)
        .select(
          db
            .select({
              itemId: items.id,
              tagId: sql`${id}`.as("tag_id"),
              createdAt: sql`${createdAt.getTime()}`.as("created_at"),
            })
            .from(items)
            .where(inArray(items.id, itemIds)),
        )
        .onConflictDoNothing()
        .run();
    },

    insert(tag) {
      db.insert(tags).values(tag).run();
    },

    save(tag) {
      db.update(tags)
        .set({ name: tag.name, description: tag.description ?? null })
        .where(eq(tags.id, tag.id))
        .run();
    },

    delete(id) {
      db.delete(tags).where(eq(tags.id, id)).run();
    },
  };
}
