import {
  and,
  eq,
  inArray,
  isNotNull,
  isNull,
  notExists,
  notInArray,
  or,
  type SQL,
  sql,
} from "drizzle-orm";
import type { DbExecutor } from "../models/db-executor.js";
import type { ItemFilter } from "../models/item-filter.js";
import type { SourceMatch } from "../models/source-match.js";
import { importEntries } from "../schema/imports.js";
import { items, itemTags } from "../schema/items.js";

function sourceCondition(match: SourceMatch): SQL {
  return match.kind === "exact"
    ? eq(items.createdBy, match.value)
    : sql`substr(${items.createdBy}, 1, ${match.value.length}) = ${match.value}`;
}

function positive(db: DbExecutor, filter: ItemFilter): SQL | undefined {
  switch (filter.kind) {
    case "tag":
      return sql`${items.id} IN ${db
        .select({ itemId: itemTags.itemId })
        .from(itemTags)
        .where(inArray(itemTags.tagId, filter.tagIds))}`;
    case "project":
      return inArray(items.projectId, filter.projectIds);
    case "noProject":
      return isNull(items.projectId);
    case "status":
      return inArray(items.status, filter.statuses);
    case "type":
      return inArray(items.type, filter.types);
    case "source":
      return or(...filter.sources.map(sourceCondition));
    case "import":
      return sql`${items.id} IN ${db
        .select({ itemId: importEntries.itemId })
        .from(importEntries)
        .where(
          and(
            inArray(importEntries.importId, filter.importIds),
            eq(importEntries.outcome, "created"),
            isNotNull(importEntries.itemId),
          ),
        )}`;
    case "untagged":
      return notExists(
        db.select({ one: sql`1` }).from(itemTags).where(eq(itemTags.itemId, items.id)),
      );
    case "failed":
      return eq(items.fetchStatus, "failed");
    case "limited":
      return eq(items.fetchStatus, "limited");
  }
}

function itemFilterCondition(db: DbExecutor, filter: ItemFilter): SQL | undefined {
  if (!filter.negated) return positive(db, filter);
  // project_id is nullable: NOT (project_id IN (…)) would drop items without a project.
  if (filter.kind === "project") {
    return or(isNull(items.projectId), notInArray(items.projectId, filter.projectIds));
  }
  const condition = positive(db, filter);
  return condition && sql`NOT (${condition})`;
}

export function itemFilterConditions(db: DbExecutor, filters: ItemFilter[]): SQL | undefined {
  return and(...filters.map((filter) => itemFilterCondition(db, filter)));
}
