import { and, eq, isNull, lt, or } from "drizzle-orm";
import type { DbExecutor } from "../models/db-executor.js";
import type { ItemTranscriptRecord } from "../models/item-transcript-record.js";
import type { ItemTranscriptRepository } from "../models/item-transcript-repository.js";
import { items, itemTranscripts } from "../schema/items.js";
import { liveItems } from "./live-items.js";

function toRecord({
  indexVersion,
  ...row
}: typeof itemTranscripts.$inferSelect): ItemTranscriptRecord {
  return indexVersion === null ? row : { ...row, indexVersion };
}

export function createItemTranscriptRepository(db: DbExecutor): ItemTranscriptRepository {
  return {
    find(itemId) {
      const row = db.select().from(itemTranscripts).where(eq(itemTranscripts.itemId, itemId)).get();
      return row && toRecord(row);
    },

    replace(transcript) {
      db.insert(itemTranscripts)
        .values({
          ...transcript,
          indexVersion: transcript.indexVersion ?? null,
          createdAt: transcript.updatedAt,
        })
        .onConflictDoUpdate({
          target: itemTranscripts.itemId,
          set: {
            language: transcript.language,
            auto: transcript.auto,
            segments: transcript.segments,
            chapters: transcript.chapters,
            indexVersion: transcript.indexVersion ?? null,
            updatedAt: transcript.updatedAt,
          },
        })
        .run();
    },

    listIdsIndexedBefore(version) {
      return db
        .select({ itemId: itemTranscripts.itemId })
        .from(itemTranscripts)
        .innerJoin(items, eq(items.id, itemTranscripts.itemId))
        .where(
          and(
            liveItems,
            or(isNull(itemTranscripts.indexVersion), lt(itemTranscripts.indexVersion, version)),
          ),
        )
        .all()
        .map((r) => r.itemId);
    },

    setIndexVersion(itemId, version) {
      db.update(itemTranscripts)
        .set({ indexVersion: version })
        .where(eq(itemTranscripts.itemId, itemId))
        .run();
    },

    delete(itemId) {
      db.delete(itemTranscripts).where(eq(itemTranscripts.itemId, itemId)).run();
    },
  };
}
