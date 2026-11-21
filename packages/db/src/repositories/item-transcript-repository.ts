import { eq } from "drizzle-orm";
import type { DbExecutor } from "../models/db-executor.js";
import type { ItemTranscriptRepository } from "../models/item-transcript-repository.js";
import { itemTranscripts } from "../schema/items.js";

export function createItemTranscriptRepository(db: DbExecutor): ItemTranscriptRepository {
  return {
    find(itemId) {
      return db.select().from(itemTranscripts).where(eq(itemTranscripts.itemId, itemId)).get();
    },

    replace(transcript) {
      db.insert(itemTranscripts)
        .values({ ...transcript, createdAt: transcript.updatedAt })
        .onConflictDoUpdate({
          target: itemTranscripts.itemId,
          set: {
            language: transcript.language,
            auto: transcript.auto,
            segments: transcript.segments,
            chapters: transcript.chapters,
            updatedAt: transcript.updatedAt,
          },
        })
        .run();
    },

    delete(itemId) {
      db.delete(itemTranscripts).where(eq(itemTranscripts.itemId, itemId)).run();
    },
  };
}
