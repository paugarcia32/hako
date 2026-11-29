import { and, asc, eq, exists, isNull, lt, or, sql } from "drizzle-orm";
import type { DbExecutor } from "../models/db-executor.js";
import type { LibraryScope } from "../models/library-scope.js";
import { userNoteAuthor } from "../models/note-author.js";
import type { NoteRecord } from "../models/note-record.js";
import type { NotesRepository } from "../models/notes-repository.js";
import { items, notes } from "../schema/items.js";
import { ownedBy, withOwner } from "./library-scope.js";
import { liveItems } from "./live-items.js";

function toRecord({ authorName, indexVersion, ...row }: typeof notes.$inferSelect): NoteRecord {
  const record: NoteRecord = {
    ...row,
    authorKind: row.author === userNoteAuthor ? "user" : "agent",
  };
  if (authorName !== null) record.authorName = authorName;
  if (indexVersion !== null) record.indexVersion = indexVersion;
  return record;
}

export function createNotesRepository(db: DbExecutor, scope: LibraryScope): NotesRepository {
  const live = withOwner(liveItems, scope, items.userId);
  const ownerCondition = ownedBy(scope, items.userId);
  const owned =
    ownerCondition &&
    exists(
      db
        .select({ one: sql`1` })
        .from(items)
        .where(and(eq(items.id, notes.itemId), ownerCondition)),
    );

  return {
    find(id) {
      const row = db
        .select()
        .from(notes)
        .where(and(eq(notes.id, id), owned))
        .get();
      return row && toRecord(row);
    },

    findUserNote(itemId) {
      const row = db
        .select()
        .from(notes)
        .where(and(eq(notes.itemId, itemId), eq(notes.author, userNoteAuthor)))
        .get();
      return row && toRecord(row);
    },

    listForItem(itemId) {
      return db
        .select()
        .from(notes)
        .where(eq(notes.itemId, itemId))
        .orderBy(asc(notes.createdAt), asc(notes.id))
        .all()
        .map(toRecord);
    },

    listItemIdsIndexedBefore(version) {
      return db
        .selectDistinct({ itemId: notes.itemId })
        .from(notes)
        .innerJoin(items, eq(items.id, notes.itemId))
        .where(and(live, or(isNull(notes.indexVersion), lt(notes.indexVersion, version))))
        .all()
        .map((r) => r.itemId);
    },

    insert(row) {
      db.insert(notes)
        .values({
          ...row,
          authorName: row.authorName ?? null,
          indexVersion: row.indexVersion ?? null,
        })
        .run();
    },

    setBody(id, bodyMd, updatedAt, indexVersion) {
      db.update(notes).set({ bodyMd, updatedAt, indexVersion }).where(eq(notes.id, id)).run();
    },

    setIndexVersion(id, version) {
      db.update(notes).set({ indexVersion: version }).where(eq(notes.id, id)).run();
    },

    delete(id) {
      db.delete(notes).where(eq(notes.id, id)).run();
    },
  };
}
