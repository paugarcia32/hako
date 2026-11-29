import { and, desc, eq, inArray, lt, ne } from "drizzle-orm";
import type { DbExecutor } from "../models/db-executor.js";
import type { ExportRecord } from "../models/export-record.js";
import type { ExportsRepository } from "../models/exports-repository.js";
import type { LibraryScope } from "../models/library-scope.js";
import { exports } from "../schema/exports.js";
import { ownedBy, ownerOf, withOwner } from "./library-scope.js";

type ExportRow = typeof exports.$inferSelect;

function toExport(row: ExportRow): ExportRecord {
  const record: ExportRecord = {
    id: row.id,
    status: row.status,
    format: row.format,
    scope: row.scope,
    filename: row.filename,
    createdBy: row.createdBy,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
  if (row.bytes !== null) record.bytes = row.bytes;
  if (row.itemCount !== null) record.itemCount = row.itemCount;
  if (row.fileCount !== null) record.fileCount = row.fileCount;
  if (row.errorCode !== null) record.errorCode = row.errorCode;
  if (row.startedAt !== null) record.startedAt = row.startedAt;
  if (row.finishedAt !== null) record.finishedAt = row.finishedAt;
  if (row.expiresAt !== null) record.expiresAt = row.expiresAt;
  return record;
}

export function createExportsRepository(db: DbExecutor, scope: LibraryScope): ExportsRepository {
  const owned = ownedBy(scope, exports.userId);

  return {
    insert(row) {
      db.insert(exports)
        .values({ ...row, userId: ownerOf(scope), status: "queued", updatedAt: row.createdAt })
        .run();
    },

    findById(id) {
      const row = db
        .select()
        .from(exports)
        .where(withOwner(eq(exports.id, id), scope, exports.userId))
        .get();
      return row && toExport(row);
    },

    listRecent(limit) {
      return db
        .select()
        .from(exports)
        .where(and(ne(exports.status, "expired"), owned))
        .orderBy(desc(exports.createdAt), desc(exports.id))
        .limit(limit)
        .all()
        .map(toExport);
    },

    transition(id, from, change, now) {
      return (
        db
          .update(exports)
          .set({ ...change, updatedAt: now })
          .where(and(eq(exports.id, id), inArray(exports.status, from), owned))
          .run().changes > 0
      );
    },

    listIdsIn(statuses) {
      return db
        .select({ id: exports.id })
        .from(exports)
        .where(and(inArray(exports.status, statuses), owned))
        .all()
        .map((r) => r.id);
    },

    listExpiredIds(now) {
      return db
        .select({ id: exports.id })
        .from(exports)
        .where(and(eq(exports.status, "done"), lt(exports.expiresAt, now), owned))
        .all()
        .map((r) => r.id);
    },
  };
}
