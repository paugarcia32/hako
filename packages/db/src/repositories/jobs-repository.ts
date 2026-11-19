import { and, asc, eq, inArray, lt, lte, sql } from "drizzle-orm";
import type { DbExecutor } from "../models/db-executor.js";
import type { JobRecord } from "../models/job-record.js";
import type { JobsRepository } from "../models/jobs-repository.js";
import { jobs } from "../schema/jobs.js";

function toRecord(row: typeof jobs.$inferSelect): JobRecord {
  const { dedupeKey, lockedAt, lastError, ...rest } = row;
  const record: JobRecord = rest;
  if (dedupeKey !== null) record.dedupeKey = dedupeKey;
  if (lockedAt !== null) record.lockedAt = lockedAt;
  if (lastError !== null) record.lastError = lastError;
  return record;
}

export function createJobsRepository(db: DbExecutor): JobsRepository {
  return {
    insert(job) {
      const result = db
        .insert(jobs)
        .values({ ...job, status: "queued", attempts: 0, updatedAt: job.createdAt })
        .onConflictDoNothing()
        .run();
      return result.changes > 0;
    },

    findById(id) {
      const row = db.select().from(jobs).where(eq(jobs.id, id)).get();
      return row && toRecord(row);
    },

    claimNext(types, now) {
      if (types.length === 0) return undefined;
      const next = db
        .select({ id: jobs.id })
        .from(jobs)
        .where(and(eq(jobs.status, "queued"), lte(jobs.runAt, now), inArray(jobs.type, types)))
        .orderBy(asc(jobs.runAt), asc(jobs.createdAt))
        .limit(1);
      const row = db
        .update(jobs)
        .set({
          status: "running",
          attempts: sql`${jobs.attempts} + 1`,
          lockedAt: now,
          updatedAt: now,
        })
        .where(and(inArray(jobs.id, next), eq(jobs.status, "queued")))
        .returning()
        .get();
      return row && toRecord(row);
    },

    complete(id, now) {
      db.update(jobs)
        .set({ status: "done", lockedAt: null, updatedAt: now })
        .where(eq(jobs.id, id))
        .run();
    },

    retry(id, runAt, error, now) {
      db.update(jobs)
        .set({ status: "queued", runAt, lastError: error, lockedAt: null, updatedAt: now })
        .where(eq(jobs.id, id))
        .run();
    },

    fail(id, error, now) {
      db.update(jobs)
        .set({ status: "failed", lastError: error, lockedAt: null, updatedAt: now })
        .where(eq(jobs.id, id))
        .run();
    },

    requeueRunning(now) {
      return db
        .update(jobs)
        .set({ status: "queued", lockedAt: null, runAt: now, updatedAt: now })
        .where(eq(jobs.status, "running"))
        .run().changes;
    },

    deleteQueuedForItems(itemIds) {
      if (itemIds.length === 0) return 0;
      return db
        .delete(jobs)
        .where(
          and(
            eq(jobs.status, "queued"),
            inArray(sql`json_extract(${jobs.payload}, '$.itemId')`, itemIds),
          ),
        )
        .run().changes;
    },

    deleteDoneBefore(cutoff) {
      return db
        .delete(jobs)
        .where(and(eq(jobs.status, "done"), lt(jobs.updatedAt, cutoff)))
        .run().changes;
    },
  };
}
