import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import type { JobErrorDetails } from "../models/job-error-details.js";
import { jobStatuses } from "../models/job-status.js";
import { jobTargetKinds } from "../models/job-target-kind.js";
import type { JsonValue } from "../models/json-value.js";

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
    createdAt: timestamp("created_at").notNull(),
    updatedAt: timestamp("updated_at").notNull(),
  },
  (t) => [
    index("jobs_status_run_at_idx").on(t.status, t.runAt),
    index("jobs_target_idx").on(t.targetKind, t.targetId, t.createdAt),
    uniqueIndex("jobs_active_dedupe_key_unique")
      .on(t.dedupeKey)
      .where(sql`${t.status} in ('queued', 'running')`),
  ],
);
