import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import { itemGroupBys } from "../models/item-group-by.js";
import { itemSorts } from "../models/item-sort.js";
import { smartViewLayouts } from "../models/smart-view-layout.js";

const timestamp = (name: string) => integer(name, { mode: "timestamp_ms" });

export const smartViews = sqliteTable(
  "smart_views",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    query: text("query").notNull(),
    icon: text("icon").notNull().default("filter"),
    color: text("color").notNull().default("neutral"),
    layout: text("layout", { enum: smartViewLayouts }).notNull().default("list"),
    sort: text("sort", { enum: itemSorts }).notNull().default("newest"),
    groupBy: text("group_by", { enum: itemGroupBys }).notNull().default("none"),
    position: integer("position").notNull(),
    createdAt: timestamp("created_at").notNull(),
    updatedAt: timestamp("updated_at").notNull(),
  },
  (t) => [
    uniqueIndex("smart_views_name_unique").on(sql`lower(${t.name})`),
    index("smart_views_position_idx").on(t.position),
  ],
);
