import { and, asc, eq, getTableColumns, max, sql } from "drizzle-orm";
import type { DbExecutor } from "../models/db-executor.js";
import type { LibraryScope } from "../models/library-scope.js";
import type { SmartViewRecord } from "../models/smart-view-record.js";
import type { SmartViewsRepository } from "../models/smart-views-repository.js";
import { smartViews } from "../schema/smart-views.js";
import { ownedBy, ownerOf, withOwner } from "./library-scope.js";

const { userId: _owner, ...viewColumns } = getTableColumns(smartViews);

export function createSmartViewsRepository(
  db: DbExecutor,
  scope: LibraryScope,
): SmartViewsRepository {
  const owned = ownedBy(scope, smartViews.userId);
  const byId = (id: string) => withOwner(eq(smartViews.id, id), scope, smartViews.userId);

  return {
    findById(id) {
      return db.select(viewColumns).from(smartViews).where(byId(id)).get();
    },

    findByName(name) {
      return db
        .select(viewColumns)
        .from(smartViews)
        .where(and(owned, sql`lower(${smartViews.name}) = lower(${name})`))
        .get();
    },

    list() {
      return db
        .select(viewColumns)
        .from(smartViews)
        .where(owned)
        .orderBy(asc(smartViews.position), asc(smartViews.id))
        .all();
    },

    nextPosition() {
      const last = db
        .select({ position: max(smartViews.position) })
        .from(smartViews)
        .where(owned)
        .get();
      return (last?.position ?? -1) + 1;
    },

    insert(view: SmartViewRecord) {
      db.insert(smartViews)
        .values({ ...view, userId: ownerOf(scope) })
        .run();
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
        .where(byId(view.id))
        .run();
    },

    setPositions(ids, updatedAt) {
      ids.forEach((id, position) => {
        db.update(smartViews).set({ position, updatedAt }).where(byId(id)).run();
      });
    },

    delete(id) {
      db.delete(smartViews).where(byId(id)).run();
    },
  };
}
