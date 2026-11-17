import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import { jobStatuses } from "../models/job-status.js";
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
    attempts: integer("attempts").notNull().default(0),
    maxAttempts: integer("max_attempts").notNull(),
    runAt: timestamp("run_at").notNull(),
    lockedAt: timestamp("locked_at"),
    lastError: text("last_error"),
    createdAt: timestamp("created_at").notNull(),
    updatedAt: timestamp("updated_at").notNull(),
  },
  (t) => [
    index("jobs_status_run_at_idx").on(t.status, t.runAt),
    uniqueIndex("jobs_active_dedupe_key_unique")
      .on(t.dedupeKey)
      .where(sql`${t.status} in ('queued', 'running')`),
  ],
);
