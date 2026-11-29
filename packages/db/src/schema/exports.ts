import { check, index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { exportFormats } from "../models/export-format.js";
import type { ExportScopeRecord } from "../models/export-scope-record.js";
import { exportStatuses } from "../models/export-status.js";
import { isActorRef } from "./actor-ref-check.js";
import { oneOf } from "./one-of.js";
import { ownerColumn } from "./owner-column.js";

const timestamp = (name: string) => integer(name, { mode: "timestamp_ms" });

export const exports = sqliteTable(
  "exports",
  {
    id: text("id").primaryKey(),
    userId: ownerColumn(),
    status: text("status", { enum: exportStatuses }).notNull(),
    format: text("format", { enum: exportFormats }).notNull(),
    scope: text("scope", { mode: "json" }).$type<ExportScopeRecord>().notNull(),
    filename: text("filename").notNull(),
    createdBy: text("created_by").notNull(),
    bytes: integer("bytes"),
    itemCount: integer("item_count"),
    fileCount: integer("file_count"),
    errorCode: text("error_code"),
    createdAt: timestamp("created_at").notNull(),
    updatedAt: timestamp("updated_at").notNull(),
    startedAt: timestamp("started_at"),
    finishedAt: timestamp("finished_at"),
    expiresAt: timestamp("expires_at"),
  },
  (t) => [
    index("exports_user_created_idx").on(t.userId, t.createdAt, t.id),
    index("exports_status_expires_idx").on(t.status, t.expiresAt),
    check("exports_status_check", oneOf(t.status, exportStatuses)),
    check("exports_format_check", oneOf(t.format, exportFormats)),
    check("exports_created_by_check", isActorRef(t.createdBy)),
  ],
);
