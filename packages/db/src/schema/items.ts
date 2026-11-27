import { sql } from "drizzle-orm";
import {
  type AnySQLiteColumn,
  check,
  index,
  integer,
  primaryKey,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import type { ActivityData } from "../models/activity-data.js";
import { activityTargetKinds } from "../models/activity-target-kind.js";
import { assetKinds } from "../models/asset-kind.js";
import { assetSources } from "../models/asset-source.js";
import { deletionKinds } from "../models/deletion-kind.js";
import type { EditableField } from "../models/editable-field.js";
import { fetchStatuses } from "../models/fetch-status.js";
import { fileKinds } from "../models/file-kind.js";
import { fileTextSources } from "../models/file-text-source.js";
import { itemStatuses } from "../models/item-status.js";
import { itemTypes } from "../models/item-type.js";
import { tagStatuses } from "../models/tag-status.js";
import { titleSources } from "../models/title-source.js";
import type { TranscriptChapter } from "../models/transcript-chapter.js";
import type { TranscriptSegment } from "../models/transcript-segment.js";
import { isActorRef } from "./actor-ref-check.js";
import { feeds } from "./feeds.js";
import { oneOf } from "./one-of.js";

const timestamp = (name: string) => integer(name, { mode: "timestamp_ms" });

export const projects = sqliteTable(
  "projects",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    description: text("description"),
    color: text("color").notNull().default("neutral"),
    icon: text("icon").notNull().default("dot"),
    position: integer("position").notNull().default(0),
    createdAt: timestamp("created_at").notNull(),
    updatedAt: timestamp("updated_at").notNull(),
    deletedAt: timestamp("deleted_at"),
    deletionId: text("deletion_id").references((): AnySQLiteColumn => deletions.id),
  },
  (t) => [
    // Names are unique among live projects only, so a trashed name can be reused.
    uniqueIndex("projects_name_unique")
      .on(sql`lower(${t.name})`)
      .where(sql`${t.deletedAt} IS NULL`),
    index("projects_position_idx").on(t.position),
    index("projects_deletion_idx").on(t.deletionId),
    check("projects_trashed_check", sql`(${t.deletedAt} IS NULL) = (${t.deletionId} IS NULL)`),
  ],
);

export const operations = sqliteTable(
  "operations",
  {
    id: text("id").primaryKey(),
    actor: text("actor").notNull(),
    actorName: text("actor_name"),
    label: text("label").notNull(),
    undoesOperationId: text("undoes_operation_id").references(
      (): AnySQLiteColumn => operations.id,
      {
        onDelete: "set null",
      },
    ),
    undoneAt: timestamp("undone_at"),
    createdAt: timestamp("created_at").notNull(),
  },
  (t) => [
    index("operations_created_idx").on(t.createdAt),
    index("operations_actor_idx").on(t.actor, t.createdAt, t.id),
    index("operations_undoes_operation_idx").on(t.undoesOperationId),
    check("operations_actor_check", isActorRef(t.actor)),
  ],
);

export const deletions = sqliteTable(
  "deletions",
  {
    id: text("id").primaryKey(),
    kind: text("kind", { enum: deletionKinds }).notNull(),
    // The actor is the operation's.
    operationId: text("operation_id")
      .notNull()
      .references(() => operations.id, { onDelete: "no action" }),
    projectId: text("project_id").references((): AnySQLiteColumn => projects.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at").notNull(),
  },
  (t) => [
    index("deletions_created_idx").on(t.createdAt, t.id),
    index("deletions_operation_idx").on(t.operationId),
    index("deletions_project_idx").on(t.projectId),
    check("deletions_kind_check", oneOf(t.kind, deletionKinds)),
    // One way only: purging a trashed project sets `project_id` to null on its deletion.
    check("deletions_project_kind_check", sql`${t.projectId} IS NULL OR ${t.kind} = 'project'`),
  ],
);

export const items = sqliteTable(
  "items",
  {
    id: text("id").primaryKey(),
    // Null for files: a file item has no source URL (see the check below).
    url: text("url"),
    urlNormalized: text("url_normalized"),
    title: text("title").notNull(),
    titleSource: text("title_source", { enum: titleSources }).notNull().default("default"),
    editedFields: text("edited_fields", { mode: "json" })
      .$type<EditableField[]>()
      .notNull()
      .default([]),
    type: text("type", { enum: itemTypes }).notNull(),
    status: text("status", { enum: itemStatuses }).notNull(),
    projectId: text("project_id").references(() => projects.id, { onDelete: "set null" }),
    createdBy: text("created_by").notNull(),
    sourceFeedId: text("source_feed_id").references((): AnySQLiteColumn => feeds.id, {
      onDelete: "set null",
    }),
    description: text("description"),
    siteName: text("site_name"),
    author: text("author"),
    publishedAt: timestamp("published_at"),
    faviconUrl: text("favicon_url"),
    imageUrl: text("image_url"),
    // Hako's own copy of the item's image (see `assets`).
    imageAssetId: text("image_asset_id").references((): AnySQLiteColumn => assets.id, {
      onDelete: "set null",
    }),
    // The original file of a file item (see `assets`).
    fileAssetId: text("file_asset_id").references((): AnySQLiteColumn => assets.id, {
      onDelete: "set null",
    }),
    language: text("language"),
    durationSeconds: integer("duration_seconds"),
    // Existing rows become pending when the column is added, so they get fetched at startup.
    fetchStatus: text("fetch_status", { enum: fetchStatuses }).notNull().default("pending"),
    fetchError: text("fetch_error"),
    fetchedVia: text("fetched_via"),
    fetchTried: text("fetch_tried", { mode: "json" }).$type<string[]>(),
    fetchedAt: timestamp("fetched_at"),
    createdAt: timestamp("created_at").notNull(),
    updatedAt: timestamp("updated_at").notNull(),
    readAt: timestamp("read_at"),
    archivedAt: timestamp("archived_at"),
    deletedAt: timestamp("deleted_at"),
    deletionId: text("deletion_id").references(() => deletions.id, { onDelete: "no action" }),
  },
  (t) => [
    index("items_created_idx").on(t.createdAt, t.id),
    index("items_image_asset_idx").on(t.imageAssetId),
    index("items_file_asset_idx").on(t.fileAssetId),
    index("items_status_created_idx").on(t.status, t.createdAt, t.id),
    index("items_project_created_idx").on(t.projectId, t.createdAt, t.id),
    index("items_title_idx").on(sql`lower(${t.title})`, t.id),
    index("items_fetch_status_idx").on(t.fetchStatus),
    // Trashed rows only: the trash queries use it, and live queries ("deleted_at IS NULL", almost
    // every row) can never pick it over an index that also gives their order.
    index("items_trashed_idx").on(t.deletedAt).where(sql`${t.deletedAt} IS NOT NULL`),
    index("items_deletion_idx").on(t.deletionId),
    index("items_source_feed_idx").on(t.sourceFeedId),
    // Links are unique by URL; files are unique by their content (see `assets.sha256`).
    uniqueIndex("items_url_normalized_unique").on(t.urlNormalized).where(sql`${t.type} <> 'file'`),
    check("items_file_has_no_url", sql`(${t.type} = 'file') = (${t.url} IS NULL)`),
    check("items_title_source_check", oneOf(t.titleSource, titleSources)),
    check("items_type_check", oneOf(t.type, itemTypes)),
    check("items_status_check", oneOf(t.status, itemStatuses)),
    check("items_fetch_status_check", oneOf(t.fetchStatus, fetchStatuses)),
    // A hand-written title is `title_source = 'user'`, never also an entry here.
    check(
      "items_edited_fields_check",
      sql`json_type(${t.editedFields}) = 'array' AND instr(${t.editedFields}, '"title"') = 0`,
    ),
    // `read_at` stays when an item goes back to the inbox, so only `archived_at` follows `status`.
    check("items_archived_check", sql`(${t.status} = 'archived') = (${t.archivedAt} IS NOT NULL)`),
    check("items_trashed_check", sql`(${t.deletedAt} IS NULL) = (${t.deletionId} IS NULL)`),
    check("items_created_by_check", isActorRef(t.createdBy)),
  ],
);

// Files Hako stores under `/data/assets/<id>/`. Rows no item points at are swept (with their
// files) once `released_at` is older than the undo window.
export const assets = sqliteTable(
  "assets",
  {
    id: text("id").primaryKey(),
    itemId: text("item_id").references((): AnySQLiteColumn => items.id, { onDelete: "cascade" }),
    kind: text("kind", { enum: assetKinds }).notNull(),
    source: text("source", { enum: assetSources }).notNull(),
    originUrl: text("origin_url"),
    mimeType: text("mime_type").notNull(),
    // Images only.
    width: integer("width"),
    height: integer("height"),
    bytes: integer("bytes").notNull(),
    sha256: text("sha256").notNull(),
    createdAt: timestamp("created_at").notNull(),
    // When the item stopped pointing at it; null while it is the item's image.
    releasedAt: timestamp("released_at"),
    // For `file` assets: the format, and the page count of a PDF.
    fileKind: text("file_kind", { enum: fileKinds }),
    pageCount: integer("page_count"),
    // The `chunkerVersion` its text was chunked with (see `file_text`).
    indexVersion: integer("index_version"),
  },
  (t) => [
    index("assets_item_idx").on(t.itemId),
    index("assets_released_idx").on(t.releasedAt),
    index("assets_sha256_idx").on(t.sha256),
    check("assets_kind_check", oneOf(t.kind, assetKinds)),
    check("assets_source_check", oneOf(t.source, assetSources)),
    check("assets_file_kind_check", oneOf(t.fileKind, fileKinds)),
    check("assets_file_check", sql`(${t.kind} = 'file') = (${t.fileKind} IS NOT NULL)`),
    check(
      "assets_image_size_check",
      sql`(${t.kind} = 'image') = (${t.width} IS NOT NULL AND ${t.height} IS NOT NULL)`,
    ),
  ],
);

// The text read from a `file` asset, per page: the source its chunks are made from, so they can
// be made again without reading the file. Page 0 is a file without pages (Markdown, text, image).
export const fileText = sqliteTable(
  "file_text",
  {
    assetId: text("asset_id")
      .notNull()
      .references(() => assets.id, { onDelete: "cascade" }),
    page: integer("page").notNull(),
    source: text("source", { enum: fileTextSources }).notNull(),
    text: text("text").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.assetId, t.page] }),
    check("file_text_source_check", oneOf(t.source, fileTextSources)),
  ],
);

export const itemContent = sqliteTable("item_content", {
  itemId: text("item_id")
    .primaryKey()
    .references(() => items.id, { onDelete: "cascade" }),
  contentMd: text("content_md").notNull(),
  wordCount: integer("word_count").notNull(),
  extractedAt: timestamp("extracted_at").notNull(),
  indexVersion: integer("index_version"),
});

// The transcript a video's fetch found; replaced on every fetch and gone when a fetch finds none.
export const itemTranscripts = sqliteTable("item_transcripts", {
  itemId: text("item_id")
    .primaryKey()
    .references(() => items.id, { onDelete: "cascade" }),
  language: text("language").notNull(),
  isAutoGenerated: integer("is_auto_generated", { mode: "boolean" }).notNull(),
  segments: text("segments", { mode: "json" }).$type<TranscriptSegment[]>().notNull(),
  chapters: text("chapters", { mode: "json" }).$type<TranscriptChapter[]>().notNull(),
  // The `chunkerVersion` its chunks were made with (see `item_content`).
  indexVersion: integer("index_version"),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at").notNull(),
});

export const notes = sqliteTable(
  "notes",
  {
    id: text("id").primaryKey(),
    itemId: text("item_id")
      .notNull()
      .references(() => items.id, { onDelete: "cascade" }),
    // `user`, or the `apiKey:<id>` ref of the agent that wrote it.
    author: text("author").notNull(),
    // The key's name when the note was written, still shown after the key is deleted.
    authorName: text("author_name"),
    bodyMd: text("body_md").notNull(),
    indexVersion: integer("index_version"),
    createdAt: timestamp("created_at").notNull(),
    updatedAt: timestamp("updated_at").notNull(),
  },
  (t) => [
    index("notes_item_idx").on(t.itemId, t.createdAt),
    uniqueIndex("notes_user_note_unique").on(t.itemId).where(sql`${t.author} = 'user'`),
    check("notes_author_check", isActorRef(t.author)),
  ],
);

// Kept in sync with the `chunks_fts` FTS5 table by triggers written by hand in 0004_search.
// Chunks with a `note_id` index a note; the others index the item's content.
export const chunks = sqliteTable(
  "chunks",
  {
    id: integer("id").primaryKey(),
    itemId: text("item_id")
      .notNull()
      .references(() => items.id, { onDelete: "cascade" }),
    noteId: text("note_id").references((): AnySQLiteColumn => notes.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    text: text("text").notNull(),
    headingPath: text("heading_path"),
    // The PDF page the chunk was read from.
    page: integer("page"),
    // Set on chunks of a video transcript: the start (in seconds) of the text the chunk begins with.
    startSeconds: real("start_seconds"),
  },
  (t) => [index("chunks_item_idx").on(t.itemId, t.position), index("chunks_note_idx").on(t.noteId)],
);

// The FTS5 rowid of each item in `items_fts`, which has no index on `item_id`: its triggers find
// the row through here instead of scanning the whole index. Kept by those triggers, not by
// foreign keys, so no cascade runs before them (see the search migration).
export const itemsFtsRows = sqliteTable(
  "items_fts_rows",
  {
    id: integer("id").primaryKey(),
    itemId: text("item_id").notNull(),
  },
  (t) => [uniqueIndex("items_fts_rows_item_unique").on(t.itemId)],
);

export const tags = sqliteTable(
  "tags",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    // The lowercased name: tags are unique and looked up case-insensitively through it.
    nameKey: text("name_key").notNull().unique(),
    description: text("description"),
    createdBy: text("created_by").notNull(),
    status: text("status", { enum: tagStatuses }).notNull(),
    createdAt: timestamp("created_at").notNull(),
    updatedAt: timestamp("updated_at").notNull(),
  },
  (t) => [
    check("tags_status_check", oneOf(t.status, tagStatuses)),
    check("tags_created_by_check", isActorRef(t.createdBy)),
  ],
);

// One row per pair the user marked "Not a duplicate", stored with tag_a_id < tag_b_id.
export const tagDuplicateDismissals = sqliteTable(
  "tag_duplicate_dismissals",
  {
    tagAId: text("tag_a_id")
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),
    tagBId: text("tag_b_id")
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.tagAId, t.tagBId] }),
    index("tag_duplicate_dismissals_tag_b_idx").on(t.tagBId),
    check("tag_duplicate_dismissals_order_check", sql`${t.tagAId} < ${t.tagBId}`),
  ],
);

export const itemTags = sqliteTable(
  "item_tags",
  {
    itemId: text("item_id")
      .notNull()
      .references(() => items.id, { onDelete: "cascade" }),
    tagId: text("tag_id")
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.itemId, t.tagId] }),
    // Covers a tag's links, so listing them never reads the table.
    index("item_tags_tag_item_idx").on(t.tagId, t.itemId, t.createdAt),
  ],
);

export const activityLog = sqliteTable(
  "activity_log",
  {
    id: text("id").primaryKey(),
    // The actor is the operation's.
    action: text("action").notNull(),
    targetKind: text("target_kind", { enum: activityTargetKinds }).notNull(),
    targetId: text("target_id").notNull(),
    data: text("data", { mode: "json" }).$type<ActivityData>().notNull(),
    operationId: text("operation_id")
      .notNull()
      .references(() => operations.id, { onDelete: "no action" }),
    createdAt: timestamp("created_at").notNull(),
  },
  (t) => [
    index("activity_log_operation_idx").on(t.operationId),
    index("activity_log_target_idx").on(t.targetKind, t.targetId),
    index("activity_log_created_idx").on(t.createdAt),
    check("activity_log_target_kind_check", oneOf(t.targetKind, activityTargetKinds)),
  ],
);
