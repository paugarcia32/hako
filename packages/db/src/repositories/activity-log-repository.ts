import {
  and,
  asc,
  count,
  desc,
  eq,
  getTableColumns,
  gte,
  inArray,
  isNull,
  ne,
  type SQL,
  sql,
} from "drizzle-orm";
import type { ActivityLogRepository } from "../models/activity-log-repository.js";
import type { DbExecutor } from "../models/db-executor.js";
import type { LibraryScope } from "../models/library-scope.js";
import { activityLog, operations } from "../schema/items.js";
import { ownedBy } from "./library-scope.js";

// Rows written in the same millisecond keep their insertion order through the rowid.
const writeOrder = [asc(activityLog.createdAt), asc(sql`"activity_log".rowid`)];
const activityColumns = { ...getTableColumns(activityLog), actor: operations.actor };

export function createActivityLogRepository(
  db: DbExecutor,
  scope: LibraryScope,
): ActivityLogRepository {
  const owned = ownedBy(scope, operations.userId);
  const selectActivity = (where?: SQL) =>
    db
      .select(activityColumns)
      .from(activityLog)
      .innerJoin(operations, eq(operations.id, activityLog.operationId))
      .where(and(owned, where));

  return {
    insert(entry) {
      db.insert(activityLog).values(entry).run();
    },

    list() {
      return selectActivity()
        .orderBy(...writeOrder)
        .all();
    },

    listForOperation(operationId) {
      return selectActivity(eq(activityLog.operationId, operationId))
        .orderBy(...writeOrder)
        .all();
    },

    listForOperations(operationIds) {
      if (operationIds.length === 0) return [];
      return selectActivity(inArray(activityLog.operationId, operationIds))
        .orderBy(...writeOrder)
        .all();
    },

    hasLaterActivity({ targetKind, targetId }, operation) {
      const row = db
        .select({ id: activityLog.id })
        .from(activityLog)
        .innerJoin(operations, eq(operations.id, activityLog.operationId))
        .where(
          and(
            owned,
            eq(activityLog.targetKind, targetKind),
            eq(activityLog.targetId, targetId),
            ne(activityLog.operationId, operation.id),
            gte(activityLog.createdAt, operation.createdAt),
            isNull(operations.undoneAt),
            isNull(operations.undoesOperationId),
          ),
        )
        .limit(1)
        .get();
      return row !== undefined;
    },

    findLatest(action, targetId) {
      return selectActivity(and(eq(activityLog.action, action), eq(activityLog.targetId, targetId)))
        .orderBy(desc(activityLog.createdAt), desc(sql`"activity_log".rowid`))
        .limit(1)
        .get();
    },

    countForOperation(operationId) {
      return (
        db
          .select({ n: count() })
          .from(activityLog)
          .where(eq(activityLog.operationId, operationId))
          .get()?.n ?? 0
      );
    },
  };
}
