import { and, asc, desc, eq, gt, inArray, isNotNull, lt, sql } from "drizzle-orm";
import type { DbExecutor } from "../models/db-executor.js";
import { importEntryOutcomes } from "../models/import-entry-outcome.js";
import type { ImportEntryRecord } from "../models/import-entry-record.js";
import type { ImportRecord } from "../models/import-record.js";
import type { ImportsRepository } from "../models/imports-repository.js";
import type { LibraryScope } from "../models/library-scope.js";
import { importEntries, imports } from "../schema/imports.js";
import { items } from "../schema/items.js";
import { inBatches } from "./in-ids.js";
import { ownedBy, ownerOf, withOwner } from "./library-scope.js";
import { liveItems } from "./live-items.js";

type ImportRow = typeof imports.$inferSelect;
type EntryRow = typeof importEntries.$inferSelect;

// SQLite caps bound parameters per statement; entries have 17 columns.
const entriesPerInsert = 50;

function toImport(row: ImportRow): ImportRecord {
  const record: ImportRecord = {
    id: row.id,
    status: row.status,
    format: row.format,
    filename: row.filename,
    bytes: row.bytes,
    createdBy: row.createdBy,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
  if (row.csvProfile !== null) record.csvProfile = row.csvProfile;
  if (row.options !== null) record.options = row.options;
  if (row.preview !== null) record.preview = row.preview;
  if (row.operationId !== null) record.operationId = row.operationId;
  if (row.errorCode !== null) record.errorCode = row.errorCode;
  if (row.startedAt !== null) record.startedAt = row.startedAt;
  if (row.finishedAt !== null) record.finishedAt = row.finishedAt;
  return record;
}

function toEntry(row: EntryRow): ImportEntryRecord {
  const record: ImportEntryRecord = {
    id: row.id,
    importId: row.importId,
    position: row.position,
    url: row.url,
    tags: row.tags,
    folders: row.folders,
    outcome: row.outcome,
  };
  if (row.urlNormalized !== null) record.urlNormalized = row.urlNormalized;
  if (row.title !== null) record.title = row.title;
  if (row.note !== null) record.note = row.note;
  if (row.description !== null) record.description = row.description;
  if (row.imageUrl !== null) record.imageUrl = row.imageUrl;
  if (row.addedAt !== null) record.addedAt = row.addedAt;
  if (row.status !== null) record.status = row.status;
  if (row.match !== null) record.match = row.match;
  if (row.itemId !== null) record.itemId = row.itemId;
  if (row.errorCode !== null) record.errorCode = row.errorCode;
  return record;
}

export function createImportsRepository(db: DbExecutor, scope: LibraryScope): ImportsRepository {
  const owned = ownedBy(scope, imports.userId);
  const byId = (id: string) => withOwner(eq(imports.id, id), scope, imports.userId);

  return {
    insert(row) {
      db.insert(imports)
        .values({ ...row, userId: ownerOf(scope), status: "reading", updatedAt: row.createdAt })
        .run();
    },

    findById(id) {
      const row = db.select().from(imports).where(byId(id)).get();
      return row && toImport(row);
    },

    listRecent(limit) {
      return db
        .select()
        .from(imports)
        .where(owned)
        .orderBy(desc(imports.createdAt), desc(imports.id))
        .limit(limit)
        .all()
        .map(toImport);
    },

    update(id, change, now) {
      db.update(imports)
        .set({ ...change, updatedAt: now })
        .where(byId(id))
        .run();
    },

    transition(id, from, change, now) {
      return (
        db
          .update(imports)
          .set({ ...change, updatedAt: now })
          .where(and(byId(id), inArray(imports.status, from)))
          .run().changes > 0
      );
    },

    listIdsWithStatus(status, updatedBefore) {
      return db
        .select({ id: imports.id })
        .from(imports)
        .where(and(owned, eq(imports.status, status), lt(imports.updatedAt, updatedBefore)))
        .all()
        .map((r) => r.id);
    },

    listIdsIn(statuses) {
      return db
        .select({ id: imports.id })
        .from(imports)
        .where(and(owned, inArray(imports.status, statuses)))
        .all()
        .map((r) => r.id);
    },

    insertEntries(entries) {
      for (const batch of inBatches(entries, entriesPerInsert)) {
        const rows = batch.map((entry) => ({
          ...entry,
          urlNormalized: entry.urlNormalized ?? null,
          title: entry.title ?? null,
          note: entry.note ?? null,
          description: entry.description ?? null,
          imageUrl: entry.imageUrl ?? null,
          addedAt: entry.addedAt ?? null,
          status: entry.status ?? null,
          match: entry.match ?? null,
          itemId: entry.itemId ?? null,
          errorCode: entry.errorCode ?? null,
        }));
        db.insert(importEntries).values(rows).run();
      }
    },

    deleteEntries(importId) {
      db.delete(importEntries).where(eq(importEntries.importId, importId)).run();
    },

    listPendingEntries(importId, limit) {
      return db
        .select()
        .from(importEntries)
        .where(and(eq(importEntries.importId, importId), eq(importEntries.outcome, "pending")))
        .orderBy(asc(importEntries.position))
        .limit(limit)
        .all()
        .map(toEntry);
    },

    listEntries(query) {
      return db
        .select()
        .from(importEntries)
        .where(
          and(
            eq(importEntries.importId, query.importId),
            query.outcome === undefined ? undefined : eq(importEntries.outcome, query.outcome),
            query.afterPosition === undefined
              ? undefined
              : gt(importEntries.position, query.afterPosition),
          ),
        )
        .orderBy(asc(importEntries.position))
        .limit(query.limit)
        .all()
        .map(toEntry);
    },

    setEntryResult(id, result) {
      db.update(importEntries)
        .set({
          outcome: result.outcome,
          itemId: result.itemId ?? null,
          errorCode: result.errorCode ?? null,
        })
        .where(eq(importEntries.id, id))
        .run();
    },

    countOutcomes(importId) {
      const counts = Object.fromEntries(importEntryOutcomes.map((o) => [o, 0])) as Record<
        (typeof importEntryOutcomes)[number],
        number
      >;
      const rows = db
        .select({ outcome: importEntries.outcome, count: sql<number>`count(*)` })
        .from(importEntries)
        .where(eq(importEntries.importId, importId))
        .groupBy(importEntries.outcome)
        .all();
      for (const row of rows) counts[row.outcome] = row.count;
      return counts;
    },

    listLiveCreatedItemIds(importId) {
      return db
        .select({ id: items.id })
        .from(importEntries)
        .innerJoin(items, eq(items.id, importEntries.itemId))
        .where(
          and(
            eq(importEntries.importId, importId),
            eq(importEntries.outcome, "created"),
            liveItems,
          ),
        )
        .orderBy(asc(importEntries.position))
        .all()
        .map((r) => r.id);
    },

    deleteEntriesOfFinishedBefore(cutoff) {
      const finished = db
        .select({ id: imports.id })
        .from(imports)
        .where(and(owned, isNotNull(imports.finishedAt), lt(imports.finishedAt, cutoff)));
      return db.delete(importEntries).where(inArray(importEntries.importId, finished)).run()
        .changes;
    },
  };
}
