import {
  and,
  asc,
  desc,
  eq,
  gte,
  inArray,
  isNotNull,
  isNull,
  lt,
  lte,
  ne,
  or,
  type SQL,
  sql,
} from "drizzle-orm";
import type { DbExecutor } from "../models/db-executor.js";
import type { FetchStatus } from "../models/fetch-status.js";
import type { JobCounts } from "../models/job-counts.js";
import type { JobCursor } from "../models/job-cursor.js";
import type { JobListQuery } from "../models/job-list-query.js";
import type { JobRecord } from "../models/job-record.js";
import type { JobState } from "../models/job-state.js";
import type { JobView } from "../models/job-view.js";
import type { JobsRepository } from "../models/jobs-repository.js";
import type { LibraryScope } from "../models/library-scope.js";
import { exports } from "../schema/exports.js";
import { imports } from "../schema/imports.js";
import { items } from "../schema/items.js";
import { jobs } from "../schema/jobs.js";
import { oneOf } from "../schema/one-of.js";
import { inIds } from "./in-ids.js";
import { ownedBy, ownedByRow } from "./library-scope.js";
import { liveItems } from "./live-items.js";

type JobRow = typeof jobs.$inferSelect;

const clearedProgress = { progressStep: null, progressDone: null, progressTotal: null };

const isRetrying = sql`(${jobs.status} = 'queued' and ${jobs.attempts} > 0 and ${jobs.errorCode} is not null)`;
const maxQueuePosition = 1000;
const finishedOrder = sql`coalesce(${jobs.finishedAt}, ${jobs.updatedAt})`;
const claimOrder = [desc(jobs.priority), asc(jobs.runAt), asc(jobs.createdAt), asc(jobs.id)];
const activeRank = sql<number>`case when ${jobs.status} = 'running' then 0 else 1 end`;

const targetItem = and(eq(jobs.targetKind, "item"), eq(items.id, jobs.targetId));
const targetImport = and(eq(jobs.targetKind, "import"), eq(imports.id, jobs.targetId));
const targetExport = and(eq(jobs.targetKind, "export"), eq(exports.id, jobs.targetId));
const batchActive = sql<number>`coalesce(sum(${jobs.status} in ('queued', 'running')), 0)`;
const batchDone = sql<number>`coalesce(sum(${jobs.status} = 'done'), 0)`;
const batchFailed = sql<number>`coalesce(sum(${jobs.status} = 'failed' and ${jobs.dismissedAt} is null), 0)`;
// Jobs of trashed items stay hidden like the items; a purged item's jobs show a bare target.
const visibleTarget = or(ne(jobs.targetKind, "item"), isNull(items.id), liveItems);

function toRecord(row: JobRow): JobRecord {
  const record: JobRecord = {
    id: row.id,
    type: row.type,
    payload: row.payload,
    status: row.status,
    target: { kind: row.targetKind },
    priority: row.priority,
    attempts: row.attempts,
    maxAttempts: row.maxAttempts,
    runAt: row.runAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
  if (row.userId !== null) record.userId = row.userId;
  if (row.targetId !== null) record.target.id = row.targetId;
  if (row.dedupeKey !== null) record.dedupeKey = row.dedupeKey;
  if (row.batchId !== null) record.batchId = row.batchId;
  if (row.lockedAt !== null) record.lockedAt = row.lockedAt;
  if (row.progressStep !== null || row.progressDone !== null || row.progressTotal !== null) {
    record.progress = {};
    if (row.progressStep !== null) record.progress.step = row.progressStep;
    if (row.progressDone !== null) record.progress.done = row.progressDone;
    if (row.progressTotal !== null) record.progress.total = row.progressTotal;
  }
  if (row.errorCode !== null) {
    record.error = { code: row.errorCode };
    if (row.errorDetails !== null) record.error.details = row.errorDetails;
  }
  if (row.lastError !== null) record.lastError = row.lastError;
  if (row.startedAt !== null) record.startedAt = row.startedAt;
  if (row.finishedAt !== null) record.finishedAt = row.finishedAt;
  if (row.dismissedAt !== null) record.dismissedAt = row.dismissedAt;
  if (row.cancelRequestedAt !== null) record.cancelRequestedAt = row.cancelRequestedAt;
  return record;
}

function stateOf(record: JobRecord): JobState {
  if (record.status === "queued" && record.attempts > 0 && record.error) return "retrying";
  return record.status;
}

function groupCondition(query: JobListQuery): SQL | undefined {
  switch (query.group) {
    case "active":
      return inArray(jobs.status, ["queued", "running"]);
    case "failed":
      return and(eq(jobs.status, "failed"), isNull(jobs.dismissedAt));
    case "done":
      // The unary `+` keeps the planner off the status index, which matches nearly every job.
      return inArray(sql`+${jobs.status}`, ["done", "cancelled"]);
  }
}

function cursorCondition(query: JobListQuery, cursor: JobCursor): SQL {
  const at = cursor.at.getTime();
  const createdAt = cursor.createdAt.getTime();
  if (query.group === "active") {
    return sql`(${activeRank}, ${jobs.runAt}, ${jobs.createdAt}, ${jobs.id}) > (${cursor.rank}, ${at}, ${createdAt}, ${cursor.id})`;
  }
  return sql`(${finishedOrder}, ${jobs.createdAt}, ${jobs.id}) < (${at}, ${createdAt}, ${cursor.id})`;
}

function cursorOf(query: JobListQuery, job: JobRecord): JobCursor {
  if (query.group === "active") {
    return {
      rank: job.status === "running" ? 0 : 1,
      at: job.runAt,
      createdAt: job.createdAt,
      id: job.id,
    };
  }
  return { rank: 0, at: job.finishedAt ?? job.updatedAt, createdAt: job.createdAt, id: job.id };
}

export function createJobsRepository(db: DbExecutor, scope: LibraryScope): JobsRepository {
  const owned = ownedBy(scope, jobs.userId);

  function viewSelect() {
    return db
      .select({
        job: jobs,
        title: sql<
          string | null
        >`coalesce(${items.title}, ${imports.filename}, ${exports.filename})`,
        url: items.url,
        fetchStatus: items.fetchStatus,
      })
      .from(jobs)
      .leftJoin(items, targetItem)
      .leftJoin(imports, targetImport)
      .leftJoin(exports, targetExport);
  }

  function queuePositions(now: Date): Map<string, number> {
    const rows = db
      .select({ id: jobs.id })
      .from(jobs)
      .where(and(eq(jobs.status, "queued"), lte(jobs.runAt, now)))
      .orderBy(...claimOrder)
      .limit(maxQueuePosition)
      .all();
    return new Map(rows.map((row, i) => [row.id, i + 1]));
  }

  function toViews(
    rows: {
      job: JobRow;
      title: string | null;
      url: string | null;
      fetchStatus: FetchStatus | null;
    }[],
    now: Date,
  ): JobView[] {
    const due = rows.some((r) => r.job.status === "queued" && r.job.runAt <= now);
    const positions = due ? queuePositions(now) : new Map<string, number>();
    return rows.map((row) => {
      const record = toRecord(row.job);
      const view: JobView = { ...record, state: stateOf(record) };
      const position = positions.get(record.id);
      if (position !== undefined) view.queuePosition = position;
      if (row.title !== null) view.targetTitle = row.title;
      if (row.url !== null) view.targetUrl = row.url;
      if (row.fetchStatus !== null) view.targetFetchStatus = row.fetchStatus;
      return view;
    });
  }

  return {
    insert(job) {
      const { target, batchId, ...rest } = job;
      const result = db
        .insert(jobs)
        .values({
          ...rest,
          userId: scope.kind === "user" ? scope.userId : null,
          targetKind: target?.kind ?? "none",
          targetId: target?.id ?? null,
          batchId: batchId ?? null,
          status: "queued",
          attempts: 0,
          updatedAt: job.createdAt,
        })
        .onConflictDoNothing()
        .run();
      return result.changes > 0;
    },

    findById(id) {
      const row = db
        .select()
        .from(jobs)
        .where(and(owned, eq(jobs.id, id)))
        .get();
      return row && toRecord(row);
    },

    findView(id, now) {
      const row = viewSelect()
        .where(and(owned, eq(jobs.id, id), visibleTarget))
        .get();
      return row && toViews([row], now)[0];
    },

    findActiveByDedupeKey(dedupeKey) {
      const row = db
        .select()
        .from(jobs)
        // Literal statuses, or the planner can't use `jobs_active_dedupe_key_unique`.
        .where(and(owned, eq(jobs.dedupeKey, dedupeKey), oneOf(jobs.status, ["queued", "running"])))
        .get();
      return row && toRecord(row);
    },

    latestForTarget(type, kind, id) {
      const row = db
        .select()
        .from(jobs)
        .where(and(owned, eq(jobs.targetKind, kind), eq(jobs.targetId, id), eq(jobs.type, type)))
        .orderBy(desc(jobs.createdAt), desc(jobs.id))
        .limit(1)
        .get();
      return row && toRecord(row);
    },

    list(query) {
      if (query.types.length === 0) return { jobs: [] };
      const conditions = [
        owned,
        inArray(jobs.type, query.types),
        groupCondition(query),
        visibleTarget,
      ];
      if (query.type) conditions.push(eq(jobs.type, query.type));
      if (query.target) {
        conditions.push(eq(jobs.targetKind, query.target.kind), eq(jobs.targetId, query.target.id));
      }
      if (query.batchId) conditions.push(eq(jobs.batchId, query.batchId));
      // Running and done batched jobs are one row (`listActiveBatches`) until asked for; failed ones are listed.
      else if (!query.target && query.group !== "failed") conditions.push(isNull(jobs.batchId));
      if (query.cursor) conditions.push(cursorCondition(query, query.cursor));
      const order =
        query.group === "active"
          ? [asc(activeRank), asc(jobs.runAt), asc(jobs.createdAt), asc(jobs.id)]
          : [desc(finishedOrder), desc(jobs.createdAt), desc(jobs.id)];
      const rows = viewSelect()
        .where(and(...conditions))
        .orderBy(...order)
        .limit(query.limit + 1)
        .all();
      const page = toViews(rows.slice(0, query.limit), query.now);
      const last = page.at(-1);
      return rows.length > query.limit && last
        ? { jobs: page, nextCursor: cursorOf(query, last) }
        : { jobs: page };
    },

    counts(types) {
      const counts: JobCounts = { running: 0, queued: 0, retrying: 0, failed: 0, byType: {} };
      if (types.length === 0) return counts;
      const rows = db
        .select({
          type: jobs.type,
          running: sql<number>`sum(${jobs.status} = 'running')`,
          retrying: sql<number>`sum(${isRetrying})`,
          queued: sql<number>`sum(${jobs.status} = 'queued' and not ${isRetrying})`,
          failed: sql<number>`sum(${jobs.status} = 'failed' and ${jobs.dismissedAt} is null)`,
        })
        .from(jobs)
        .leftJoin(items, targetItem)
        .where(
          and(
            ownedByRow(scope, jobs.userId),
            inArray(jobs.type, types),
            oneOf(jobs.status, ["queued", "running", "failed"]),
            visibleTarget,
          ),
        )
        .groupBy(jobs.type)
        .all();
      for (const row of rows) {
        const active = row.running + row.queued + row.retrying;
        counts.running += row.running;
        counts.queued += row.queued;
        counts.retrying += row.retrying;
        counts.failed += row.failed;
        if (active > 0 || row.failed > 0) counts.byType[row.type] = { active, failed: row.failed };
      }
      return counts;
    },

    listActiveBatches(types) {
      if (types.length === 0) return [];
      return db
        .select({
          id: sql<string>`${jobs.batchId}`,
          title: sql<string>`coalesce(${imports.filename}, '')`,
          total: sql<number>`count(*)`,
          active: batchActive,
          done: batchDone,
          failed: batchFailed,
        })
        .from(jobs)
        .leftJoin(imports, eq(imports.id, jobs.batchId))
        .where(and(owned, isNotNull(jobs.batchId), inArray(jobs.type, types)))
        .groupBy(jobs.batchId)
        .having(sql`${batchActive} > 0`)
        .orderBy(sql`min(${jobs.createdAt})`)
        .all();
    },

    countBatch(batchId) {
      const row = db
        .select({
          total: sql<number>`count(*)`,
          active: batchActive,
          done: batchDone,
          failed: batchFailed,
        })
        .from(jobs)
        .where(and(owned, eq(jobs.batchId, batchId)))
        .get();
      return row ?? { total: 0, active: 0, done: 0, failed: 0 };
    },

    listFailedIds(types, batchId) {
      if (types.length === 0) return [];
      return db
        .select({ id: jobs.id })
        .from(jobs)
        .leftJoin(items, targetItem)
        .where(
          and(
            owned,
            inArray(jobs.type, types),
            eq(jobs.status, "failed"),
            isNull(jobs.dismissedAt),
            visibleTarget,
            batchId === undefined ? undefined : eq(jobs.batchId, batchId),
          ),
        )
        .orderBy(asc(jobs.createdAt), asc(jobs.id))
        .all()
        .map((r) => r.id);
    },

    claimNext(types, now, minPriority) {
      if (types.length === 0) return undefined;
      const next = db
        .select({ id: jobs.id })
        .from(jobs)
        .where(
          and(
            eq(jobs.status, "queued"),
            lte(jobs.runAt, now),
            inArray(jobs.type, types),
            minPriority === undefined ? undefined : gte(jobs.priority, minPriority),
          ),
        )
        .orderBy(...claimOrder)
        .limit(1);
      const row = db
        .update(jobs)
        .set({
          status: "running",
          attempts: sql`${jobs.attempts} + 1`,
          lockedAt: now,
          startedAt: now,
          ...clearedProgress,
          updatedAt: now,
        })
        .where(and(inArray(jobs.id, next), eq(jobs.status, "queued")))
        .returning()
        .get();
      return row && toRecord(row);
    },

    setProgress(id, progress) {
      db.update(jobs)
        .set({
          progressStep: progress.step ?? null,
          progressDone: progress.done ?? null,
          progressTotal: progress.total ?? null,
        })
        .where(and(owned, eq(jobs.id, id), eq(jobs.status, "running")))
        .run();
    },

    complete(id, now) {
      return (
        db
          .update(jobs)
          .set({
            status: "done",
            lockedAt: null,
            ...clearedProgress,
            finishedAt: now,
            updatedAt: now,
          })
          .where(and(owned, eq(jobs.id, id), eq(jobs.status, "running")))
          .run().changes > 0
      );
    },

    retry(id, runAt, failure, now) {
      return (
        db
          .update(jobs)
          .set({
            status: "queued",
            runAt,
            errorCode: failure.code,
            errorDetails: failure.details ?? null,
            lastError: `${failure.code}: ${failure.message}`,
            lockedAt: null,
            ...clearedProgress,
            updatedAt: now,
          })
          .where(and(owned, eq(jobs.id, id), eq(jobs.status, "running")))
          .run().changes > 0
      );
    },

    fail(id, failure, now) {
      return (
        db
          .update(jobs)
          .set({
            status: "failed",
            errorCode: failure.code,
            errorDetails: failure.details ?? null,
            lastError: `${failure.code}: ${failure.message}`,
            lockedAt: null,
            ...clearedProgress,
            finishedAt: now,
            updatedAt: now,
          })
          .where(and(owned, eq(jobs.id, id), eq(jobs.status, "running")))
          .run().changes > 0
      );
    },

    requeue(id, now) {
      return (
        db
          .update(jobs)
          .set({
            status: "queued",
            attempts: 0,
            runAt: now,
            errorCode: null,
            errorDetails: null,
            lastError: null,
            lockedAt: null,
            ...clearedProgress,
            startedAt: null,
            finishedAt: null,
            dismissedAt: null,
            cancelRequestedAt: null,
            updatedAt: now,
          })
          .where(and(owned, eq(jobs.id, id), inArray(jobs.status, ["failed", "cancelled"])))
          .run().changes > 0
      );
    },

    cancel(id, now) {
      return (
        db
          .update(jobs)
          .set({ status: "cancelled", finishedAt: now, updatedAt: now })
          .where(and(owned, eq(jobs.id, id), eq(jobs.status, "queued")))
          .run().changes > 0
      );
    },

    requestCancel(id, now) {
      return (
        db
          .update(jobs)
          .set({ cancelRequestedAt: now, updatedAt: now })
          .where(and(owned, eq(jobs.id, id), eq(jobs.status, "running")))
          .run().changes > 0
      );
    },

    listCancelRequested(ids) {
      if (ids.length === 0) return [];
      return db
        .select({ id: jobs.id })
        .from(jobs)
        .where(
          and(
            owned,
            inArray(jobs.id, ids),
            eq(jobs.status, "running"),
            isNotNull(jobs.cancelRequestedAt),
          ),
        )
        .all()
        .map((r) => r.id);
    },

    markCancelled(id, now) {
      return (
        db
          .update(jobs)
          .set({
            status: "cancelled",
            lockedAt: null,
            ...clearedProgress,
            finishedAt: now,
            updatedAt: now,
          })
          .where(and(owned, eq(jobs.id, id), eq(jobs.status, "running")))
          .run().changes > 0
      );
    },

    dismiss(id, now) {
      return (
        db
          .update(jobs)
          .set({ dismissedAt: now, updatedAt: now })
          .where(and(owned, eq(jobs.id, id), eq(jobs.status, "failed"), isNull(jobs.dismissedAt)))
          .run().changes > 0
      );
    },

    dismissFailedWithDedupeKey(dedupeKey, now) {
      return db
        .update(jobs)
        .set({ dismissedAt: now, updatedAt: now })
        .where(
          and(
            owned,
            eq(jobs.dedupeKey, dedupeKey),
            eq(jobs.status, "failed"),
            isNull(jobs.dismissedAt),
          ),
        )
        .run().changes;
    },

    requeueRunning(now) {
      db.update(jobs)
        .set({
          status: "cancelled",
          lockedAt: null,
          ...clearedProgress,
          finishedAt: now,
          updatedAt: now,
        })
        .where(and(eq(jobs.status, "running"), isNotNull(jobs.cancelRequestedAt)))
        .run();
      return db
        .update(jobs)
        .set({ status: "queued", lockedAt: null, ...clearedProgress, runAt: now, updatedAt: now })
        .where(and(eq(jobs.status, "running"), lt(jobs.attempts, jobs.maxAttempts)))
        .run().changes;
    },

    listRunning() {
      return db.select().from(jobs).where(eq(jobs.status, "running")).all().map(toRecord);
    },

    deleteQueuedForItems(itemIds) {
      if (itemIds.length === 0) return 0;
      return db
        .delete(jobs)
        .where(
          and(
            owned,
            eq(jobs.status, "queued"),
            eq(jobs.targetKind, "item"),
            inIds(jobs.targetId, itemIds),
          ),
        )
        .run().changes;
    },

    deleteDoneBefore(cutoff) {
      return db
        .delete(jobs)
        .where(and(eq(jobs.status, "done"), lt(finishedOrder, cutoff.getTime())))
        .run().changes;
    },

    deleteFailedOrCancelledBefore(cutoff) {
      return db
        .delete(jobs)
        .where(
          and(inArray(jobs.status, ["failed", "cancelled"]), lt(finishedOrder, cutoff.getTime())),
        )
        .run().changes;
    },
  };
}
