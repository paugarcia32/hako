import { and, eq, lt, or, type SQL } from "drizzle-orm";
import type { SQLiteColumn } from "drizzle-orm/sqlite-core";
import type { TimeIdCursor } from "../models/time-id-cursor.js";

export function olderThan(
  at: SQLiteColumn,
  id: SQLiteColumn,
  cursor: TimeIdCursor | undefined,
): SQL | undefined {
  if (!cursor) return undefined;
  return or(lt(at, cursor.at), and(eq(at, cursor.at), lt(id, cursor.id)));
}
