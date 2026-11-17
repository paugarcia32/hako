import { eq } from "drizzle-orm";
import type { DbExecutor } from "../models/db-executor.js";
import type { ItemContentRepository } from "../models/item-content-repository.js";
import { itemContent } from "../schema/items.js";

export function createItemContentRepository(db: DbExecutor): ItemContentRepository {
  return {
    find(itemId) {
      return db.select().from(itemContent).where(eq(itemContent.itemId, itemId)).get();
    },

    upsert(content) {
      db.insert(itemContent)
        .values(content)
        .onConflictDoUpdate({
          target: itemContent.itemId,
          set: {
            contentMd: content.contentMd,
            wordCount: content.wordCount,
            extractedAt: content.extractedAt,
          },
        })
        .run();
    },

    delete(itemId) {
      db.delete(itemContent).where(eq(itemContent.itemId, itemId)).run();
    },
  };
}
