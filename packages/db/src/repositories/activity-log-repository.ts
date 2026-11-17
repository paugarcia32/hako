import { asc } from "drizzle-orm";
import type { ActivityLogRepository } from "../models/activity-log-repository.js";
import type { DbExecutor } from "../models/db-executor.js";
import { activityLog } from "../schema/items.js";

export function createActivityLogRepository(db: DbExecutor): ActivityLogRepository {
  return {
    insert(entry) {
      db.insert(activityLog).values(entry).run();
    },

    list() {
      return db.select().from(activityLog).orderBy(asc(activityLog.createdAt)).all();
    },
  };
}
