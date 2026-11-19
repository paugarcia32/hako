import { and, asc, count, desc, eq, sql } from "drizzle-orm";
import type { ActivityLogRepository } from "../models/activity-log-repository.js";
import type { DbExecutor } from "../models/db-executor.js";
import { activityLog } from "../schema/items.js";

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
