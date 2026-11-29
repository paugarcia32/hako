import { check, index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import { importEntryMatches } from "../models/import-entry-match.js";
import { importEntryOutcomes } from "../models/import-entry-outcome.js";
import { importFormats } from "../models/import-format.js";
import type { ImportOptionsRecord } from "../models/import-options-record.js";
import type { ImportPreview } from "../models/import-preview.js";
import { importStatuses } from "../models/import-status.js";
import { itemStatuses } from "../models/item-status.js";
import { isActorRef } from "./actor-ref-check.js";
import { operations } from "./items.js";
import { oneOf } from "./one-of.js";
import { ownerColumn } from "./owner-column.js";

const timestamp = (name: string) => integer(name, { mode: "timestamp_ms" });

export const imports = sqliteTable(
  "imports",
  {
    id: text("id").primaryKey(),
    userId: ownerColumn(),
    status: text("status", { enum: importStatuses }).notNull(),
    format: text("format", { enum: importFormats }).notNull(),
    csvProfile: text("csv_profile"),
    filename: text("filename").notNull(),
    bytes: integer("bytes").notNull(),
    createdBy: text("created_by").notNull(),
    options: text("options", { mode: "json" }).$type<ImportOptionsRecord>(),
    preview: text("preview", { mode: "json" }).$type<ImportPreview>(),
    operationId: text("operation_id").references(() => operations.id, { onDelete: "set null" }),
    errorCode: text("error_code"),
    createdAt: timestamp("created_at").notNull(),
    updatedAt: timestamp("updated_at").notNull(),
    startedAt: timestamp("started_at"),
    finishedAt: timestamp("finished_at"),
  },
  (t) => [
    index("imports_user_created_idx").on(t.userId, t.createdAt, t.id),
    index("imports_operation_idx").on(t.operationId),
    check("imports_status_check", oneOf(t.status, importStatuses)),
    check("imports_format_check", oneOf(t.format, importFormats)),
    check("imports_created_by_check", isActorRef(t.createdBy)),
  ],
);

export const importEntries = sqliteTable(
  "import_entries",
  {
    id: text("id").primaryKey(),
    importId: text("import_id")
      .notNull()
      .references(() => imports.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    url: text("url").notNull(),
    urlNormalized: text("url_normalized"),
    title: text("title"),
    note: text("note"),
    description: text("description"),
    imageUrl: text("image_url"),
    tags: text("tags", { mode: "json" }).$type<string[]>().notNull(),
    folders: text("folders", { mode: "json" }).$type<string[]>().notNull(),
    addedAt: timestamp("added_at"),
    status: text("status", { enum: itemStatuses }),
    match: text("match", { enum: importEntryMatches }),
    outcome: text("outcome", { enum: importEntryOutcomes }).notNull(),
    // Not a foreign key: a purged item leaves the entry as a record of what was imported.
    itemId: text("item_id"),
    errorCode: text("error_code"),
  },
  (t) => [
    uniqueIndex("import_entries_position_unique").on(t.importId, t.position),
    index("import_entries_outcome_idx").on(t.importId, t.outcome, t.position),
    check("import_entries_status_check", oneOf(t.status, itemStatuses)),
    check("import_entries_match_check", oneOf(t.match, importEntryMatches)),
    check("import_entries_outcome_check", oneOf(t.outcome, importEntryOutcomes)),
  ],
);
