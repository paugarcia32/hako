import {
  and,
  count,
  desc,
  eq,
  exists,
  inArray,
  isNotNull,
  isNull,
  lt,
  notExists,
  or,
  type SQL,
  sql,
} from "drizzle-orm";
import type { DbExecutor } from "../models/db-executor.js";
import type { DeletionRecord } from "../models/deletion-record.js";
import type { DeletionSummary } from "../models/deletion-summary.js";
import type { ItemSelectRow } from "../models/item-select-row.js";
import type { LibraryScope } from "../models/library-scope.js";
import type { TrashRepository } from "../models/trash-repository.js";
import type { TrashedItemRecord } from "../models/trashed-item-record.js";
import type { TrashedProjectRecord } from "../models/trashed-project-record.js";
import { assets, deletions, items, operations, projects } from "../schema/items.js";
import { inIds } from "./in-ids.js";
import { createItemReader } from "./item-reader.js";
import { ownedBy, ownedByRow, withOwner } from "./library-scope.js";
import { trashedItems as anyTrashedItems } from "./live-items.js";
import { olderThan } from "./older-than.js";
import { toProjectRecord } from "./projects-repository.js";
import { hasNormalizedUrl } from "./url-match.js";

function toDeletion(
  { projectId, ...row }: typeof deletions.$inferSelect,
  actor: string,
): DeletionRecord {
  return projectId === null ? { ...row, actor } : { ...row, actor, projectId };
}

function toTrashedProject(row: typeof projects.$inferSelect): TrashedProjectRecord | undefined {
  if (!row.deletedAt || !row.deletionId) return undefined;
  return { ...toProjectRecord(row), deletedAt: row.deletedAt, deletionId: row.deletionId };
}

export function createTrashRepository(db: DbExecutor, scope: LibraryScope): TrashRepository {
  const reader = createItemReader(db);
  const trashedItems = withOwner(anyTrashedItems, scope, items.userId);
  const trashedProjects = withOwner(isNotNull(projects.deletedAt), scope, projects.userId);
  const ownedOperation = ownedBy(scope, operations.userId);
  const ownedDeletion =
    ownedOperation &&
    exists(
      db
        .select({ one: sql`1` })
        .from(operations)
        .where(and(eq(operations.id, deletions.operationId), ownedOperation)),
    );

  function toTrashed(rows: ItemSelectRow[]): TrashedItemRecord[] {
    const records = reader.toRecords(rows);
    return rows.flatMap(({ item }, i) => {
      const record = records[i];
      if (!record || !item.deletedAt || !item.deletionId) return [];
      return [{ ...record, deletedAt: item.deletedAt, deletionId: item.deletionId }];
    });
  }

  function selectTrashed(where: SQL | undefined) {
    return reader.select(and(trashedItems, where));
  }

  return {
    insertDeletion(deletion) {
      db.insert(deletions).values(deletion).run();
    },

    findDeletion(id) {
      const row = db
        .select({ deletion: deletions, actor: operations.actor })
        .from(deletions)
        .innerJoin(operations, eq(operations.id, deletions.operationId))
        .where(and(eq(deletions.id, id), ownedOperation))
        .get();
      return row && toDeletion(row.deletion, row.actor);
    },

    listDeletions({ after, limit }) {
      const stillTrashed = and(eq(items.deletionId, deletions.id), trashedItems);
      const itemCount = sql<number>`(SELECT count(*) FROM ${items} WHERE ${stillTrashed})`;
      const rows = db
        .select({ deletion: deletions, actor: operations.actor, itemCount, project: projects })
        .from(deletions)
        .innerJoin(operations, eq(operations.id, deletions.operationId))
        .leftJoin(projects, and(eq(projects.deletionId, deletions.id), trashedProjects))
        .where(
          and(
            ownedByRow(scope, operations.userId),
            olderThan(deletions.createdAt, deletions.id, after),
            or(sql`EXISTS (SELECT 1 FROM ${items} WHERE ${stillTrashed})`, isNotNull(projects.id)),
          ),
        )
        .orderBy(desc(deletions.createdAt), desc(deletions.id))
        .limit(limit + 1)
        .all();
      const page = rows.slice(0, limit).map(({ deletion, actor, itemCount, project }) => {
        const summary: DeletionSummary = { ...toDeletion(deletion, actor), itemCount };
        if (project) {
          summary.project = {
            id: project.id,
            name: project.name,
            color: project.color,
            icon: project.icon,
          };
        }
        return summary;
      });
      const last = page.at(-1);
      return rows.length > limit && last
        ? { deletions: page, next: { at: last.createdAt, id: last.id } }
        : { deletions: page };
    },

    listItems(deletionId, { after, limit }) {
      const rows = selectTrashed(
        and(eq(items.deletionId, deletionId), olderThan(items.createdAt, items.id, after)),
      )
        .orderBy(desc(items.createdAt), desc(items.id))
        .limit(limit + 1)
        .all();
      const page = toTrashed(rows.slice(0, limit));
      const last = page.at(-1);
      return rows.length > limit && last
        ? { items: page, next: { at: last.createdAt, id: last.id } }
        : { items: page };
    },

    listPreviews(deletionIds, perDeletion) {
      if (deletionIds.length === 0) return [];
      const ranked = db.all<{ id: string }>(sql`
        SELECT id FROM (
          SELECT ${items.id} AS id, row_number() OVER (
            PARTITION BY ${items.deletionId} ORDER BY ${items.createdAt} DESC, ${items.id} DESC
          ) AS n
          FROM ${items}
          WHERE ${trashedItems} AND ${inIds(items.deletionId, deletionIds)}
        ) WHERE n <= ${perDeletion}`);
      if (ranked.length === 0) return [];
      return toTrashed(
        selectTrashed(
          inIds(
            items.id,
            ranked.map((r) => r.id),
          ),
        )
          .orderBy(desc(items.createdAt), desc(items.id))
          .all(),
      );
    },

    findItem(id) {
      return toTrashed(selectTrashed(eq(items.id, id)).all())[0];
    },

    findItemTitles(ids) {
      if (ids.length === 0) return [];
      return db
        .select({ id: items.id, title: items.title })
        .from(items)
        .where(and(trashedItems, inIds(items.id, ids)))
        .all();
    },

    findItems(ids) {
      if (ids.length === 0) return [];
      return toTrashed(selectTrashed(inIds(items.id, ids)).all());
    },

    findItemByNormalizedUrl(urlNormalized) {
      return toTrashed(selectTrashed(hasNormalizedUrl(urlNormalized)).all())[0];
    },

    findFileBySha256(sha256) {
      const ids = db
        .select({ id: items.id })
        .from(items)
        .innerJoin(assets, eq(items.fileAssetId, assets.id))
        .where(
          and(
            anyTrashedItems,
            ownedByRow(scope, items.userId),
            ownedBy(scope, assets.userId),
            eq(assets.sha256, sha256),
          ),
        )
        .all();
      const id = ids[0]?.id;
      return id === undefined ? undefined : toTrashed(selectTrashed(eq(items.id, id)).all())[0];
    },

    itemIdsInDeletions(deletionIds) {
      if (deletionIds.length === 0) return [];
      return db
        .select({ id: items.id })
        .from(items)
        .where(and(trashedItems, inArray(items.deletionId, deletionIds)))
        .all()
        .map((r) => r.id);
    },

    deletionIdsCreatedBefore(cutoff) {
      return db
        .select({ id: deletions.id })
        .from(deletions)
        .where(and(lt(deletions.createdAt, cutoff), ownedDeletion))
        .all()
        .map((r) => r.id);
    },

    allItemIds() {
      return db
        .select({ id: items.id })
        .from(items)
        .where(trashedItems)
        .all()
        .map((r) => r.id);
    },

    countItems() {
      return db.select({ n: count() }).from(items).where(trashedItems).get()?.n ?? 0;
    },

    countItemsInDeletionsCreatedBefore(cutoff) {
      return (
        db
          .select({ n: count() })
          .from(items)
          .innerJoin(deletions, eq(deletions.id, items.deletionId))
          .where(and(trashedItems, lt(deletions.createdAt, cutoff)))
          .get()?.n ?? 0
      );
    },

    trash(ids, deletionId, at) {
      if (ids.length === 0) return [];
      return db
        .update(items)
        .set({ deletedAt: at, deletionId })
        .where(
          withOwner(
            and(inIds(items.id, ids), isNull(items.deletedAt)) ?? sql`0`,
            scope,
            items.userId,
          ),
        )
        .returning({ id: items.id })
        .all()
        .map((r) => r.id);
    },

    restore(ids) {
      if (ids.length === 0) return;
      db.update(items)
        .set({ deletedAt: null, deletionId: null })
        .where(and(inIds(items.id, ids), trashedItems))
        .run();
    },

    purge(ids) {
      if (ids.length === 0) return;
      db.delete(items)
        .where(and(inIds(items.id, ids), trashedItems))
        .run();
    },

    findProject(id) {
      const row = db
        .select()
        .from(projects)
        .where(and(trashedProjects, eq(projects.id, id)))
        .get();
      return row && toTrashedProject(row);
    },

    trashProject(id, deletionId, at) {
      db.update(projects)
        .set({ deletedAt: at, deletionId, updatedAt: at })
        .where(
          and(eq(projects.id, id), isNull(projects.deletedAt), ownedBy(scope, projects.userId)),
        )
        .run();
    },

    restoreProject(id, name, at) {
      db.update(projects)
        .set({ deletedAt: null, deletionId: null, name, updatedAt: at })
        .where(and(eq(projects.id, id), trashedProjects))
        .run();
    },

    projectIdsInDeletions(deletionIds) {
      if (deletionIds.length === 0) return [];
      return db
        .select({ id: projects.id })
        .from(projects)
        .where(and(trashedProjects, inArray(projects.deletionId, deletionIds)))
        .all()
        .map((r) => r.id);
    },

    allProjectIds() {
      return db
        .select({ id: projects.id })
        .from(projects)
        .where(trashedProjects)
        .all()
        .map((r) => r.id);
    },

    purgeProjects(ids) {
      if (ids.length === 0) return;
      db.delete(projects)
        .where(and(inIds(projects.id, ids), trashedProjects))
        .run();
    },

    deleteEmptyDeletions() {
      return db
        .delete(deletions)
        .where(
          and(
            ownedDeletion,
            notExists(
              db.select({ one: sql`1` }).from(items).where(eq(items.deletionId, deletions.id)),
            ),
            notExists(
              db
                .select({ one: sql`1` })
                .from(projects)
                .where(eq(projects.deletionId, deletions.id)),
            ),
          ),
        )
        .run().changes;
    },
  };
}
