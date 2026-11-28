import { type SQL, type SQLWrapper, sql } from "drizzle-orm";

// Literal values: an index on this expression only matches the query when they are the same text.
export function rankOf(column: SQLWrapper, values: readonly string[]): SQL {
  const cases = values.map((value, i) => sql.raw(`WHEN '${value}' THEN ${i}`));
  return sql`(CASE ${column} ${sql.join(cases, sql` `)} ELSE ${sql.raw(String(values.length))} END)`;
}
