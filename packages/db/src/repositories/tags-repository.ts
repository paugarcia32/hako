import { asc, count, eq, inArray } from "drizzle-orm";
import type { DbExecutor } from "../models/db-executor.js";
import type { TagRecord } from "../models/tag-record.js";
import type { TagsRepository } from "../models/tags-repository.js";
import { itemTags, tags } from "../schema/items.js";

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
        .select({ tag: tags, itemCount: count(itemTags.itemId) })
        .from(tags)
        .leftJoin(itemTags, eq(itemTags.tagId, tags.id))
        .groupBy(tags.id)
        .orderBy(asc(tags.name))
        .all()
        .map(({ tag, itemCount }) => ({ ...toRecord(tag), itemCount }));
    },

    countItems(id) {
      return db.select({ n: count() }).from(itemTags).where(eq(itemTags.tagId, id)).get()?.n ?? 0;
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
