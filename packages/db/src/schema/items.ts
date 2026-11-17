import { sql } from "drizzle-orm";
import {
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import type { ActivityData } from "../models/activity-data.js";
import { fetchStatuses } from "../models/fetch-status.js";
import { itemStatuses } from "../models/item-status.js";
import { itemTypes } from "../models/item-type.js";
import { titleSources } from "../models/title-source.js";

const timestamp = (name: string) => integer(name, { mode: "timestamp_ms" });

export const projects = sqliteTable(
  "projects",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    description: text("description"),
    createdAt: timestamp("created_at").notNull(),
    updatedAt: timestamp("updated_at").notNull(),
  },
  (t) => [uniqueIndex("projects_name_unique").on(sql`lower(${t.name})`)],
);

export const items = sqliteTable(
  "items",
  {
    id: text("id").primaryKey(),
    url: text("url").notNull(),
    urlNormalized: text("url_normalized").notNull().unique(),
    title: text("title").notNull(),
    titleSource: text("title_source", { enum: titleSources }).notNull().default("default"),
    type: text("type", { enum: itemTypes }).notNull(),
    status: text("status", { enum: itemStatuses }).notNull(),
    projectId: text("project_id").references(() => projects.id, { onDelete: "set null" }),
    source: text("source").notNull(),
    description: text("description"),
    siteName: text("site_name"),
    faviconUrl: text("favicon_url"),
    imageUrl: text("image_url"),
    lang: text("lang"),
    // Existing rows become pending when the column is added, so they get fetched at startup.
    fetchStatus: text("fetch_status", { enum: fetchStatuses }).notNull().default("pending"),
    fetchError: text("fetch_error"),
    fetchedAt: timestamp("fetched_at"),
    createdAt: timestamp("created_at").notNull(),
    updatedAt: timestamp("updated_at").notNull(),
    readAt: timestamp("read_at"),
    archivedAt: timestamp("archived_at"),
  },
  (t) => [
    index("items_created_idx").on(t.createdAt, t.id),
    index("items_status_created_idx").on(t.status, t.createdAt, t.id),
    index("items_project_idx").on(t.projectId),
    index("items_fetch_status_idx").on(t.fetchStatus),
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

// Kept in sync with the `chunks_fts` FTS5 table by triggers written by hand in 0004_search.
export const chunks = sqliteTable(
  "chunks",
  {
    id: integer("id").primaryKey(),
    itemId: text("item_id")
      .notNull()
      .references(() => items.id, { onDelete: "cascade" }),
    ord: integer("ord").notNull(),
    text: text("text").notNull(),
    headingPath: text("heading_path"),
  },
  (t) => [index("chunks_item_idx").on(t.itemId, t.ord)],
);

export const tags = sqliteTable("tags", {
  id: text("id").primaryKey(),
  name: text("name").notNull().unique(),
  description: text("description"),
  createdAt: timestamp("created_at").notNull(),
});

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
  (t) => [primaryKey({ columns: [t.itemId, t.tagId] }), index("item_tags_tag_idx").on(t.tagId)],
);

export const activityLog = sqliteTable(
  "activity_log",
  {
    id: text("id").primaryKey(),
    actor: text("actor").notNull(),
    action: text("action").notNull(),
    targetType: text("target_type").notNull(),
    targetId: text("target_id").notNull(),
    data: text("data", { mode: "json" }).$type<ActivityData>().notNull(),
    createdAt: timestamp("created_at").notNull(),
  },
  (t) => [
    index("activity_log_target_idx").on(t.targetType, t.targetId),
    index("activity_log_created_idx").on(t.createdAt),
  ],
);
