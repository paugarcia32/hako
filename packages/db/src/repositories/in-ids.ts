import { type SQL, type SQLWrapper, sql } from "drizzle-orm";

// One JSON parameter instead of one per id, so SQLite's 32,766 bound-variable limit never applies.
export function inIds(column: SQLWrapper, ids: readonly string[]): SQL {
  return sql`${column} IN (SELECT value FROM json_each(${JSON.stringify(ids)}))`;
}

export const rowsPerInsert = 500;

export function inBatches<T>(rows: readonly T[], size: number = rowsPerInsert): T[][] {
  const batches: T[][] = [];
  for (let i = 0; i < rows.length; i += size) batches.push(rows.slice(i, i + size));
  return batches;
}
