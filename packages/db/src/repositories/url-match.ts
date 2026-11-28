import { and, eq, type SQL, sql } from "drizzle-orm";
import { items } from "../schema/items.js";

// The partial index's condition, as a literal, or the planner can't use the index.
export function hasNormalizedUrl(urlNormalized: string): SQL | undefined {
  return and(eq(items.urlNormalized, urlNormalized), sql`${items.type} <> 'file'`);
}
