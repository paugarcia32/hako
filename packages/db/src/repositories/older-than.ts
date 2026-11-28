import { type SQL, sql } from "drizzle-orm";
import type { SQLiteColumn } from "drizzle-orm/sqlite-core";
import type { TimeIdCursor } from "../models/time-id-cursor.js";

export function olderThan(
  at: SQLiteColumn,
  id: SQLiteColumn,
  cursor: TimeIdCursor | undefined,
): SQL | undefined {
  if (!cursor) return undefined;
  return sql`(${at}, ${id}) < (${cursor.at.getTime()}, ${cursor.id})`;
}
