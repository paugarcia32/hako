import { type SQL, sql } from "drizzle-orm";
import type { SQLiteColumn } from "drizzle-orm/sqlite-core";

// For id lists with no upper bound (a whole tag, an import, the trash): the ids travel as one JSON
// parameter, so SQLite's limit of 32,766 bound variables never applies. The lookup still uses
// the column's index.
export function inIds(column: SQLiteColumn, ids: readonly string[]): SQL {
  return sql`${column} IN (SELECT value FROM json_each(${JSON.stringify(ids)}))`;
}

// Rows per multi-row INSERT: with a few columns each, far below the bound-variable limit.
export const rowsPerInsert = 500;

export function inBatches<T>(rows: readonly T[], size: number = rowsPerInsert): T[][] {
  const batches: T[][] = [];
  for (let i = 0; i < rows.length; i += size) batches.push(rows.slice(i, i + size));
  return batches;
}
