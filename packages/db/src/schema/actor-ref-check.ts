import { type SQL, sql } from "drizzle-orm";
import type { AnySQLiteColumn } from "drizzle-orm/sqlite-core";
import { apiKeyRefPrefix, feedRefPrefix, systemRef, userRef } from "../models/actor-ref-prefix.js";

// GLOB, not LIKE: LIKE ignores case, so it would accept `APIKEY:x`.
export function isActorRef(column: AnySQLiteColumn): SQL {
  return sql`${column} IN (${sql.raw(`'${userRef}', '${systemRef}'`)}) OR ${column} GLOB ${sql.raw(`'${apiKeyRefPrefix}?*'`)} OR ${column} GLOB ${sql.raw(`'${feedRefPrefix}?*'`)}`;
}
