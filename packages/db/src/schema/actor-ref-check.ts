import { type SQL, type SQLWrapper, sql } from "drizzle-orm";
import { apiKeyRefPrefix, feedRefPrefix, systemRef, userRef } from "../models/actor-ref-prefix.js";

// GLOB, not LIKE: LIKE ignores case and can't use an index.
export function isApiKeyRef(column: SQLWrapper): SQL {
  return sql`${column} GLOB ${sql.raw(`'${apiKeyRefPrefix}?*'`)}`;
}

export function isActorRef(column: SQLWrapper): SQL {
  return sql`${column} IN (${sql.raw(`'${userRef}', '${systemRef}'`)}) OR ${isApiKeyRef(column)} OR ${column} GLOB ${sql.raw(`'${feedRefPrefix}?*'`)}`;
}
