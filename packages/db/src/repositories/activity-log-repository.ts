import { and, asc, count, desc, eq, gte, inArray, isNull, ne, sql } from "drizzle-orm";
import type { ActivityLogRepository } from "../models/activity-log-repository.js";
import type { DbExecutor } from "../models/db-executor.js";
import { activityLog, operations } from "../schema/items.js";

// Rows written in the same millisecond keep their insertion order through the rowid.
const writeOrder = [asc(activityLog.createdAt), asc(sql`rowid`)];

export function createActivityLogRepository(db: DbExecutor): ActivityLogRepository {
  return {
    insert(entry) {
      db.insert(activityLog).values(entry).run();
    },

    list() {
      return db
        .select()
        .from(activityLog)
        .orderBy(...writeOrder)
        .all();
    },

    listForOperation(operationId) {
      return db
        .select()
        .from(activityLog)
        .where(eq(activityLog.operationId, operationId))
        .orderBy(...writeOrder)
        .all();
    },

    listForOperations(operationIds) {
      if (operationIds.length === 0) return [];
      return db
        .select()
        .from(activityLog)
        .where(inArray(activityLog.operationId, operationIds))
        .orderBy(...writeOrder)
        .all();
    },

    hasLaterActivity({ targetType, targetId }, operation) {
      const row = db
        .select({ id: activityLog.id })
        .from(activityLog)
        .innerJoin(operations, eq(operations.id, activityLog.operationId))
        .where(
          and(
            eq(activityLog.targetType, targetType),
            eq(activityLog.targetId, targetId),
            ne(activityLog.operationId, operation.id),
            gte(activityLog.createdAt, operation.createdAt),
            isNull(operations.undoneAt),
            isNull(operations.undoOf),
          ),
        )
        .limit(1)
        .get();
      return row !== undefined;
    },

    findLatest(action, targetId) {
      return db
        .select()
        .from(activityLog)
        .where(and(eq(activityLog.action, action), eq(activityLog.targetId, targetId)))
        .orderBy(desc(activityLog.createdAt), desc(sql`rowid`))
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
