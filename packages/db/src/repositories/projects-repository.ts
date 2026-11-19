import { and, asc, count, eq, sql } from "drizzle-orm";
import type { DbExecutor } from "../models/db-executor.js";
import type { ProjectRecord } from "../models/project-record.js";
import type { ProjectsRepository } from "../models/projects-repository.js";
import { items, projects } from "../schema/items.js";
import { liveItems } from "./live-items.js";

function toRecord(row: typeof projects.$inferSelect): ProjectRecord {
  const record: ProjectRecord = {
    id: row.id,
    name: row.name,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
  if (row.description !== null) record.description = row.description;
  return record;
}

export function createProjectsRepository(db: DbExecutor): ProjectsRepository {
  return {
    findById(id) {
      const row = db.select().from(projects).where(eq(projects.id, id)).get();
      return row && toRecord(row);
    },

    findByName(name) {
      const row = db
        .select()
        .from(projects)
        .where(sql`lower(${projects.name}) = lower(${name})`)
        .get();
      return row && toRecord(row);
    },

    listWithCounts() {
      return db
        .select({ project: projects, itemCount: count(items.id) })
        .from(projects)
        .leftJoin(items, and(eq(items.projectId, projects.id), liveItems))
        .groupBy(projects.id)
        .orderBy(asc(sql`lower(${projects.name})`))
        .all()
        .map(({ project, itemCount }) => ({ ...toRecord(project), itemCount }));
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

    insert(project) {
      db.insert(projects).values(project).run();
    },

    save(project) {
      db.update(projects)
        .set({
          name: project.name,
          description: project.description ?? null,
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
