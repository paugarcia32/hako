import { asc, eq } from "drizzle-orm";
import type { ChunkRecord } from "../models/chunk-record.js";
import type { ChunksRepository } from "../models/chunks-repository.js";
import type { DbExecutor } from "../models/db-executor.js";
import { chunks } from "../schema/items.js";

function toRecord({ headingPath, ...row }: typeof chunks.$inferSelect): ChunkRecord {
  return headingPath === null ? row : { ...row, headingPath };
}

export function createChunksRepository(db: DbExecutor): ChunksRepository {
  function deleteForItem(itemId: string) {
    db.delete(chunks).where(eq(chunks.itemId, itemId)).run();
  }

  return {
    listForItem(itemId) {
      return db
        .select()
        .from(chunks)
        .where(eq(chunks.itemId, itemId))
        .orderBy(asc(chunks.ord))
        .all()
        .map(toRecord);
    },

    replaceForItem(itemId, next) {
      deleteForItem(itemId);
      if (next.length === 0) return;
      db.insert(chunks)
        .values(
          next.map((chunk, ord) => ({
            itemId,
            ord,
            text: chunk.text,
            headingPath: chunk.headingPath ?? null,
          })),
        )
        .run();
    },

    deleteForItem,
  };
}
