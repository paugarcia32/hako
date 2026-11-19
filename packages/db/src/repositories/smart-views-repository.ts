import { asc, eq, max, sql } from "drizzle-orm";
import type { DbExecutor } from "../models/db-executor.js";
import type { SmartViewRecord } from "../models/smart-view-record.js";
import type { SmartViewsRepository } from "../models/smart-views-repository.js";
import { smartViews } from "../schema/smart-views.js";

export function createSmartViewsRepository(db: DbExecutor): SmartViewsRepository {
  return {
    findById(id) {
      return db.select().from(smartViews).where(eq(smartViews.id, id)).get();
    },

    findByName(name) {
      return db
        .select()
        .from(smartViews)
        .where(sql`lower(${smartViews.name}) = lower(${name})`)
        .get();
    },

    list() {
      return db
        .select()
        .from(smartViews)
        .orderBy(asc(smartViews.position), asc(smartViews.id))
        .all();
    },

    nextPosition() {
      const last = db
        .select({ position: max(smartViews.position) })
        .from(smartViews)
        .get();
      return (last?.position ?? -1) + 1;
    },

    insert(view: SmartViewRecord) {
      db.insert(smartViews).values(view).run();
    },

    save(view) {
      db.update(smartViews)
        .set({
          name: view.name,
          query: view.query,
          icon: view.icon,
          color: view.color,
          layout: view.layout,
          sort: view.sort,
          groupBy: view.groupBy,
          position: view.position,
          updatedAt: view.updatedAt,
        })
        .where(eq(smartViews.id, view.id))
        .run();
    },

    setPositions(ids, updatedAt) {
      ids.forEach((id, position) => {
        db.update(smartViews).set({ position, updatedAt }).where(eq(smartViews.id, id)).run();
      });
    },

    delete(id) {
      db.delete(smartViews).where(eq(smartViews.id, id)).run();
    },
  };
}
