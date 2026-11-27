import { type SQL, type SQLWrapper, sql } from "drizzle-orm";
import { apiKeyRefPrefix, feedRefPrefix, systemRef, userRef } from "../models/actor-ref-prefix.js";

// GLOB, not LIKE: LIKE ignores case, so it would accept `APIKEY:x` and could not use an index on
// the column (a literal GLOB prefix becomes a range seek).
export function isApiKeyRef(column: SQLWrapper): SQL {
  return sql`${column} GLOB ${sql.raw(`'${apiKeyRefPrefix}?*'`)}`;
}

export function isActorRef(column: SQLWrapper): SQL {
  return sql`${column} IN (${sql.raw(`'${userRef}', '${systemRef}'`)}) OR ${isApiKeyRef(column)} OR ${column} GLOB ${sql.raw(`'${feedRefPrefix}?*'`)}`;
}
