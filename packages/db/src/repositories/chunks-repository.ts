import { and, asc, eq, isNull } from "drizzle-orm";
import type { ChunkRecord } from "../models/chunk-record.js";
import type { ChunksRepository } from "../models/chunks-repository.js";
import type { DbExecutor } from "../models/db-executor.js";
import type { NewChunk } from "../models/new-chunk.js";
import { chunks } from "../schema/items.js";

function toRecord({
  headingPath,
  noteId,
  page,
  startSeconds,
  ...row
}: typeof chunks.$inferSelect): ChunkRecord {
  const record: ChunkRecord = row;
  if (headingPath !== null) record.headingPath = headingPath;
  if (page !== null) record.page = page;
  if (startSeconds !== null) record.startSeconds = startSeconds;
  if (noteId !== null) record.noteId = noteId;
  return record;
}

const contentOf = (itemId: string) => and(eq(chunks.itemId, itemId), isNull(chunks.noteId));

export function createChunksRepository(db: DbExecutor): ChunksRepository {
  function deleteForItem(itemId: string) {
    db.delete(chunks).where(contentOf(itemId)).run();
  }

  function insert(itemId: string, noteId: string | null, next: NewChunk[]) {
    if (next.length === 0) return;
    db.insert(chunks)
      .values(
        next.map((chunk, position) => ({
          itemId,
          noteId,
          position,
          text: chunk.text,
          headingPath: chunk.headingPath ?? null,
          page: chunk.page ?? null,
          startSeconds: chunk.startSeconds ?? null,
        })),
      )
      .run();
  }

  return {
    listForItem(itemId) {
      return db
        .select()
        .from(chunks)
        .where(contentOf(itemId))
        .orderBy(asc(chunks.position))
        .all()
        .map(toRecord);
    },

    replaceForItem(itemId, next) {
      deleteForItem(itemId);
      insert(itemId, null, next);
    },

    deleteForItem,

    listForNote(noteId) {
      return db
        .select()
        .from(chunks)
        .where(eq(chunks.noteId, noteId))
        .orderBy(asc(chunks.position))
        .all()
        .map(toRecord);
    },

    replaceForNote(note, next) {
      db.delete(chunks).where(eq(chunks.noteId, note.id)).run();
      insert(note.itemId, note.id, next);
    },
  };
}
