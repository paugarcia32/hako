import { and, eq, isNull, lt, or } from "drizzle-orm";
import type { DbExecutor } from "../models/db-executor.js";
import type { ItemContentRecord } from "../models/item-content-record.js";
import type { ItemContentRepository } from "../models/item-content-repository.js";
import type { LibraryScope } from "../models/library-scope.js";
import { itemContent, items } from "../schema/items.js";
import { withOwner } from "./library-scope.js";
import { liveItems } from "./live-items.js";

function toRecord({ indexVersion, ...row }: typeof itemContent.$inferSelect): ItemContentRecord {
  return indexVersion === null ? row : { ...row, indexVersion };
}

export function createItemContentRepository(
  db: DbExecutor,
  scope: LibraryScope,
): ItemContentRepository {
  const live = withOwner(liveItems, scope, items.userId);

  return {
    find(itemId) {
      const row = db.select().from(itemContent).where(eq(itemContent.itemId, itemId)).get();
      return row && toRecord(row);
    },

    listIdsIndexedBefore(version) {
      return db
        .select({ itemId: itemContent.itemId })
        .from(itemContent)
        .innerJoin(items, eq(items.id, itemContent.itemId))
        .where(
          and(live, or(isNull(itemContent.indexVersion), lt(itemContent.indexVersion, version))),
        )
        .all()
        .map((r) => r.itemId);
    },

    upsert(content) {
      const values = { ...content, indexVersion: content.indexVersion ?? null };
      db.insert(itemContent)
        .values(values)
        .onConflictDoUpdate({
          target: itemContent.itemId,
          set: {
            contentMd: values.contentMd,
            wordCount: values.wordCount,
            extractedAt: values.extractedAt,
            indexVersion: values.indexVersion,
          },
        })
        .run();
    },

    setIndexVersion(itemId, version) {
      db.update(itemContent)
        .set({ indexVersion: version })
        .where(eq(itemContent.itemId, itemId))
        .run();
    },

    delete(itemId) {
      db.delete(itemContent).where(eq(itemContent.itemId, itemId)).run();
    },
  };
}
