import { and, eq, type SQL, sql } from "drizzle-orm";
import { items } from "../schema/items.js";

// Repeats the condition of the partial index `items_url_normalized_unique` as a literal: with
// a bound parameter SQLite can't tell that the index applies, and scans every item.
export function hasNormalizedUrl(urlNormalized: string): SQL | undefined {
  return and(eq(items.urlNormalized, urlNormalized), sql`${items.type} <> 'file'`);
}
