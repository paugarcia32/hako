import { and, asc, count, eq, isNull, max, type SQL, sql } from "drizzle-orm";
import type { DbExecutor } from "../models/db-executor.js";
import type { ItemStatus } from "../models/item-status.js";
import type { LibraryScope } from "../models/library-scope.js";
import type { ProjectRecord } from "../models/project-record.js";
import type { ProjectStats } from "../models/project-stats.js";
import type { ProjectsRepository } from "../models/projects-repository.js";
import { items, projects } from "../schema/items.js";
import { ownerOf, withOwner } from "./library-scope.js";
import { liveItems } from "./live-items.js";

function countStatus(status: ItemStatus) {
  return sql<number>`count(case when ${items.status} = ${status} then 1 end)`;
}

const statsColumns = {
  itemCount: count(items.id),
  inbox: countStatus("inbox"),
  read: countStatus("read"),
  archived: countStatus("archived"),
  lastItemAt: max(items.createdAt),
};

type StatsRow = {
  itemCount: number;
  inbox: number;
  read: number;
  archived: number;
  lastItemAt: Date | null;
};

function toStats({ itemCount, inbox, read, archived, lastItemAt }: StatsRow): ProjectStats {
  const stats: ProjectStats = { itemCount, counts: { inbox, read, archived } };
  if (lastItemAt) stats.lastItemAt = lastItemAt;
  return stats;
}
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

export function createProjectsRepository(db: DbExecutor, scope: LibraryScope): ProjectsRepository {
  const liveProjects = withOwner(isNull(projects.deletedAt), scope, projects.userId);
  const byId = (id: string) => withOwner(eq(projects.id, id), scope, projects.userId);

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
        .select({ project: projects, ...statsColumns })
        .from(projects)
        .leftJoin(items, and(eq(items.projectId, projects.id), liveItems))
        .where(liveProjects)
        .groupBy(projects.id)
        .orderBy(...sidebarOrder)
        .all()
        .map(({ project, ...stats }) => ({ ...toProjectRecord(project), ...toStats(stats) }));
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

    stats(id) {
      const row = db
        .select(statsColumns)
        .from(items)
        .where(and(liveItems, eq(items.projectId, id)))
        .get();
      return row ? toStats(row) : { itemCount: 0, counts: { inbox: 0, read: 0, archived: 0 } };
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
        db.update(projects).set({ position, updatedAt }).where(byId(id)).run();
      });
    },

    insert(project) {
      db.insert(projects)
        .values({ ...project, userId: ownerOf(scope) })
        .run();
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
        .where(byId(project.id))
        .run();
    },

    delete(id) {
      db.delete(projects).where(byId(id)).run();
    },
  };
}
