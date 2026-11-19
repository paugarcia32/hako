import { and, asc, count, eq, isNull, max, type SQL, sql } from "drizzle-orm";
import type { DbExecutor } from "../models/db-executor.js";
import type { ItemStatusCounts } from "../models/item-status-counts.js";
import type { ProjectRecord } from "../models/project-record.js";
import type { ProjectsRepository } from "../models/projects-repository.js";
import { items, projects } from "../schema/items.js";
import { liveItems } from "./live-items.js";

const liveProjects = isNull(projects.deletedAt);
const sidebarOrder = [asc(projects.position), asc(sql`lower(${projects.name})`)];

export function toProjectRecord(row: typeof projects.$inferSelect): ProjectRecord {
  const record: ProjectRecord = {
    id: row.id,
    name: row.name,
    color: row.color,
    icon: row.icon,
    position: row.position,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
  if (row.description !== null) record.description = row.description;
  return record;
}

export function createProjectsRepository(db: DbExecutor): ProjectsRepository {
  function findOne(where: SQL) {
    const row = db.select().from(projects).where(and(liveProjects, where)).get();
    return row && toProjectRecord(row);
  }

  return {
    findById(id) {
      return findOne(eq(projects.id, id));
    },

    findByName(name) {
      return findOne(sql`lower(${projects.name}) = lower(${name})`);
    },

    list() {
      return db
        .select()
        .from(projects)
        .where(liveProjects)
        .orderBy(...sidebarOrder)
        .all()
        .map(toProjectRecord);
    },

    listWithCounts() {
      return db
        .select({ project: projects, itemCount: count(items.id) })
        .from(projects)
        .leftJoin(items, and(eq(items.projectId, projects.id), liveItems))
        .where(liveProjects)
        .groupBy(projects.id)
        .orderBy(...sidebarOrder)
        .all()
        .map(({ project, itemCount }) => ({ ...toProjectRecord(project), itemCount }));
    },

    countItems(id) {
      return (
        db
          .select({ n: count() })
          .from(items)
          .where(and(liveItems, eq(items.projectId, id)))
          .get()?.n ?? 0
      );
    },

    countItemsByStatus(id) {
      const counts: ItemStatusCounts = { inbox: 0, read: 0, archived: 0 };
      const rows = db
        .select({ status: items.status, n: count() })
        .from(items)
        .where(and(liveItems, eq(items.projectId, id)))
        .groupBy(items.status)
        .all();
      for (const { status, n } of rows) counts[status] = n;
      return counts;
    },

    nextPosition() {
      const top = db
        .select({ top: max(projects.position) })
        .from(projects)
        .where(liveProjects)
        .get()?.top;
      return top === null || top === undefined ? 0 : top + 1;
    },

    setPositions(ids, updatedAt) {
      ids.forEach((id, position) => {
        db.update(projects).set({ position, updatedAt }).where(eq(projects.id, id)).run();
      });
    },

    insert(project) {
      db.insert(projects).values(project).run();
    },

    save(project) {
      db.update(projects)
        .set({
          name: project.name,
          description: project.description ?? null,
          color: project.color,
          icon: project.icon,
          updatedAt: project.updatedAt,
        })
        .where(eq(projects.id, project.id))
        .run();
    },

    delete(id) {
      db.delete(projects).where(eq(projects.id, id)).run();
    },
  };
}
