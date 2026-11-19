import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import type { JsonValue } from "../models/json-value.js";

export const appSettings = sqliteTable("app_settings", {
  key: text("key").primaryKey(),
  value: text("value", { mode: "json" }).$type<JsonValue>().notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
});
