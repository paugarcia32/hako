import { sql } from "drizzle-orm";
import { check, index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import type { JobErrorDetails } from "../models/job-error-details.js";
import { jobStatuses } from "../models/job-status.js";
import { jobTargetKinds } from "../models/job-target-kind.js";
import type { JsonValue } from "../models/json-value.js";
import { oneOf } from "./one-of.js";

const timestamp = (name: string) => integer(name, { mode: "timestamp_ms" });

export const jobs = sqliteTable(
  "jobs",
  {
    id: text("id").primaryKey(),
    type: text("type").notNull(),
    payload: text("payload", { mode: "json" }).$type<JsonValue>().notNull(),
    dedupeKey: text("dedupe_key"),
    status: text("status", { enum: jobStatuses }).notNull(),
    targetKind: text("target_kind", { enum: jobTargetKinds }).notNull().default("none"),
    targetId: text("target_id"),
    // Jobs enqueued together for one piece of work (e.g. the fetches of an import).
    batchId: text("batch_id"),
    // Higher runs first; negative jobs never take the last free worker.
    priority: integer("priority").notNull().default(0),
    attempts: integer("attempts").notNull().default(0),
    maxAttempts: integer("max_attempts").notNull(),
    runAt: timestamp("run_at").notNull(),
    lockedAt: timestamp("locked_at"),
    progressStep: text("progress_step"),
    progressDone: integer("progress_done"),
    progressTotal: integer("progress_total"),
    errorCode: text("error_code"),
    errorDetails: text("error_details", { mode: "json" }).$type<JobErrorDetails>(),
    // Internal only (logs and debugging); clients get `error_code` and `error_details`.
    lastError: text("last_error"),
    startedAt: timestamp("started_at"),
    finishedAt: timestamp("finished_at"),
    dismissedAt: timestamp("dismissed_at"),
    cancelRequestedAt: timestamp("cancel_requested_at"),
    createdAt: timestamp("created_at").notNull(),
    updatedAt: timestamp("updated_at").notNull(),
  },
  (t) => [
    // Same order as the runner's claim, so the next job is the first index entry that is due.
    index("jobs_claim_idx").on(t.status, sql`${t.priority} desc`, t.runAt, t.createdAt, t.id),
    // Batched jobs only: a plain list asks for "batch_id IS NULL", which must not pick this index
    // over the one that gives its order. Any "batch_id = ?" still uses it.
    index("jobs_batch_idx").on(t.batchId, t.status).where(sql`${t.batchId} IS NOT NULL`),
    index("jobs_target_idx").on(t.targetKind, t.targetId, t.createdAt),
    // The order of the finished lists (`finishedOrder` in the jobs repository), newest first.
    index("jobs_finished_order_idx").on(
      sql`coalesce(${t.finishedAt}, ${t.updatedAt})`,
      t.createdAt,
      t.id,
    ),
    uniqueIndex("jobs_active_dedupe_key_unique")
      .on(t.dedupeKey)
      .where(sql`${t.status} in ('queued', 'running')`),
    check("jobs_status_check", oneOf(t.status, jobStatuses)),
    check("jobs_target_kind_check", oneOf(t.targetKind, jobTargetKinds)),
  ],
);
