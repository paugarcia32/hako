import { and, eq, isNull, ne, not, notExists, or, type SQL, sql } from "drizzle-orm";
import type { DbExecutor } from "../models/db-executor.js";
import type { ItemFilter } from "../models/item-filter.js";
import { items, itemTags } from "../schema/items.js";

function positive(db: DbExecutor, filter: ItemFilter): SQL {
  switch (filter.kind) {
    case "tag":
      return sql`${items.id} IN ${db
        .select({ itemId: itemTags.itemId })
        .from(itemTags)
        .where(eq(itemTags.tagId, filter.tagId))}`;
    case "project":
      return eq(items.projectId, filter.projectId);
    case "noProject":
      return isNull(items.projectId);
    case "status":
      return eq(items.status, filter.status);
    case "type":
      return eq(items.type, filter.type);
    case "untagged":
      return notExists(
        db.select({ one: sql`1` }).from(itemTags).where(eq(itemTags.itemId, items.id)),
      );
    case "failed":
      return eq(items.fetchStatus, "failed");
  }
}

function itemFilterCondition(db: DbExecutor, filter: ItemFilter): SQL | undefined {
  if (!filter.negated) return positive(db, filter);
  // project_id is nullable: NOT (project_id = x) would drop items without a project.
  if (filter.kind === "project") {
    return or(isNull(items.projectId), ne(items.projectId, filter.projectId));
  }
  return not(positive(db, filter));
}

export function itemFilterConditions(db: DbExecutor, filters: ItemFilter[]): SQL | undefined {
  return and(...filters.map((filter) => itemFilterCondition(db, filter)));
}
