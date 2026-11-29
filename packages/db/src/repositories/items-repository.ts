import { and, count, eq, isNotNull, isNull, notInArray, type SQL, sql } from "drizzle-orm";
import type { DbExecutor } from "../models/db-executor.js";
import type { ItemCountQuery } from "../models/item-count-query.js";
import { type ItemGroupCount, noProjectGroupKey } from "../models/item-group-count.js";
import type { ItemsRepository } from "../models/items-repository.js";
import type { LibraryScope } from "../models/library-scope.js";
import { feeds } from "../schema/feeds.js";
import { assets, items, itemTags, projects } from "../schema/items.js";
import { storedEditedFields } from "./edited-fields.js";
import { inIds } from "./in-ids.js";
import { itemFilterConditions } from "./item-filter-condition.js";
import {
  afterCursor,
  cursorKey,
  groupColumns,
  listColumns,
  orderBy,
  parseCursorKey,
} from "./item-order.js";
import { createItemReader, itemWithProject } from "./item-reader.js";
import { ownedBy, ownedByRow, ownerOf, withOwner } from "./library-scope.js";
import { liveItems } from "./live-items.js";
import { textMatchConditions } from "./text-match.js";
import { hasNormalizedUrl } from "./url-match.js";

export function createItemsRepository(db: DbExecutor, scope: LibraryScope): ItemsRepository {
  const reader = createItemReader(db);
  const owned = ownedBy(scope, items.userId);
  const live = withOwner(liveItems, scope, items.userId);
  const liveByRow = and(liveItems, ownedByRow(scope, items.userId)) ?? liveItems;
  const byId = (id: string) => withOwner(eq(items.id, id), scope, items.userId);
  const byIds = (ids: string[]) => withOwner(inIds(items.id, ids), scope, items.userId);

  function selectItems(where: SQL | undefined) {
    return reader.select(and(live, where));
  }

  const toRecords = reader.toRecords;

  function where({ filters, text }: ItemCountQuery): SQL[] | undefined {
    const textConditions = text ? textMatchConditions(text) : [];
    if (!textConditions) return undefined;
    const filterCondition = itemFilterConditions(db, filters);
    const inProject = filters.some((f) => f.kind === "project" && !f.negated);
    const scoped = inProject ? liveByRow : live;
    return filterCondition
      ? [scoped, filterCondition, ...textConditions]
      : [scoped, ...textConditions];
  }

  return {
    findById(id) {
      return toRecords(selectItems(eq(items.id, id)).all())[0];
    },

    findTitles(ids) {
      if (ids.length === 0) return [];
      return db
        .select({ id: items.id, title: items.title })
        .from(items)
        .where(and(live, inIds(items.id, ids)))
        .all();
    },

    findByIds(ids) {
      if (ids.length === 0) return [];
      return toRecords(selectItems(inIds(items.id, ids)).all());
    },

    findByNormalizedUrl(urlNormalized) {
      return toRecords(selectItems(hasNormalizedUrl(urlNormalized)).all())[0];
    },

    findFileBySha256(sha256) {
      const ids = db
        .select({ id: items.id })
        .from(items)
        .innerJoin(assets, eq(items.fileAssetId, assets.id))
        .where(and(liveByRow, ownedBy(scope, assets.userId), eq(assets.sha256, sha256)))
        .all();
      const id = ids[0]?.id;
      return id === undefined ? undefined : toRecords(selectItems(eq(items.id, id)).all())[0];
    },

    list(query) {
      const conditions = where(query);
      if (!conditions) return { items: [] };
      const columns = listColumns(query.sort, query.groupBy);
      if (query.after) conditions.push(afterCursor(columns, query.after) ?? sql`0`);
      // Only ids go through the sort; the page's whole rows are read afterwards.
      const sorted = db
        .select({ id: items.id })
        .from(items)
        .leftJoin(projects, eq(items.projectId, projects.id))
        .where(and(...conditions))
        .orderBy(orderBy(columns))
        .limit(query.limit + 1)
        .as("sorted");
      const rows = db
        .select({ ...itemWithProject, key: cursorKey(columns) })
        .from(sorted)
        // CROSS JOIN keeps `sorted` as the outer loop; an inner join lets SQLite walk every item for the order.
        .crossJoin(items)
        .leftJoin(projects, eq(items.projectId, projects.id))
        .leftJoin(feeds, eq(items.sourceFeedId, feeds.id))
        .where(eq(items.id, sorted.id))
        .orderBy(orderBy(columns))
        .all();
      const page = rows.slice(0, query.limit);
      const last = page.at(-1);
      const records = toRecords(page);
      return rows.length > query.limit && last
        ? { items: records, next: parseCursorKey(last.key) }
        : { items: records };
    },

    count(query) {
      const conditions = where(query);
      if (!conditions) return 0;
      return (
        db
          .select({ n: count() })
          .from(items)
          .where(and(...conditions))
          .get()?.n ?? 0
      );
    },

    countGroups(query, groupBy) {
      const conditions = where(query);
      if (!conditions) return [];
      const key =
        groupBy === "project"
          ? sql<string>`coalesce(${items.projectId}, ${noProjectGroupKey})`
          : groupBy === "status"
            ? sql<string>`${items.status}`
            : sql<string>`${items.type}`;
      return db
        .select({ key, projectName: projects.name, n: count() })
        .from(items)
        .leftJoin(projects, eq(items.projectId, projects.id))
        .where(and(...conditions))
        .groupBy(key)
        .orderBy(orderBy(groupColumns(groupBy)))
        .all()
        .map(({ key, projectName, n }): ItemGroupCount => {
          const group: ItemGroupCount = { key, count: n };
          if (projectName !== null) group.projectName = projectName;
          return group;
        });
    },

    listIdsByFetchStatus(status) {
      return db
        .select({ id: items.id })
        .from(items)
        .where(and(live, eq(items.fetchStatus, status)))
        .orderBy(items.createdAt)
        .all()
        .map((r) => r.id);
    },

    insert(row) {
      const { editedFields, ...rest } = row;
      const userId = ownerOf(scope);
      db.insert(items)
        .values(
          editedFields
            ? { ...rest, userId, editedFields: storedEditedFields(editedFields) }
            : { ...rest, userId },
        )
        .run();
    },

    save(row) {
      db.update(items)
        .set({
          url: row.url,
          urlNormalized: row.urlNormalized,
          title: row.title,
          titleSource: row.titleSource,
          ...(row.editedFields && { editedFields: storedEditedFields(row.editedFields) }),
          description: row.description ?? null,
          status: row.status,
          projectId: row.projectId ?? null,
          updatedAt: row.updatedAt,
          readAt: row.readAt ?? null,
          archivedAt: row.archivedAt ?? null,
        })
        .where(byId(row.id))
        .run();
    },

    saveFetchResult(id, result) {
      db.update(items)
        .set({
          title: result.title,
          titleSource: result.titleSource,
          type: result.type,
          description: result.description ?? null,
          siteName: result.siteName ?? null,
          author: result.author ?? null,
          publishedAt: result.publishedAt ?? null,
          faviconUrl: result.faviconUrl ?? null,
          imageUrl: result.imageUrl ?? null,
          language: result.language ?? null,
          durationSeconds: result.durationSeconds ?? null,
          fetchStatus: result.fetchStatus,
          fetchError: result.fetchError ?? null,
          fetchedVia: result.fetchedVia ?? null,
          fetchTried: result.fetchTried ?? null,
          fetchedAt: result.fetchedAt,
          updatedAt: result.updatedAt,
        })
        .where(byId(id))
        .run();
    },

    setFetchState(id, state) {
      db.update(items)
        .set({
          type: state.type,
          fetchStatus: state.fetchStatus,
          fetchError: state.fetchError ?? null,
          fetchedVia: state.fetchedVia ?? null,
          updatedAt: state.updatedAt,
        })
        .where(byId(id))
        .run();
    },

    setEditedFields(id, fields, titleSource) {
      db.update(items)
        .set({ editedFields: storedEditedFields(fields), ...(titleSource && { titleSource }) })
        .where(byId(id))
        .run();
    },

    setTitle(id, title, titleSource, at) {
      db.update(items).set({ title, titleSource, updatedAt: at }).where(byId(id)).run();
    },

    setFile(id, fileAssetId, at) {
      db.update(items)
        .set({ type: "file", url: null, urlNormalized: null, fileAssetId, updatedAt: at })
        .where(byId(id))
        .run();
    },

    setImage(id, assetId, at) {
      const previous = db
        .select({ assetId: items.imageAssetId })
        .from(items)
        .where(byId(id))
        .get()?.assetId;
      db.update(items)
        .set({ imageAssetId: assetId ?? null })
        .where(byId(id))
        .run();
      if (previous && previous !== assetId) {
        db.update(assets).set({ releasedAt: at }).where(eq(assets.id, previous)).run();
      }
      if (assetId) {
        db.update(assets).set({ releasedAt: null }).where(eq(assets.id, assetId)).run();
      }
    },

    listImagesToStore() {
      return db
        .select({ id: items.id, imageUrl: items.imageUrl })
        .from(items)
        .where(
          and(
            live,
            isNotNull(items.imageUrl),
            isNull(items.imageAssetId),
            sql`NOT EXISTS (SELECT 1 FROM json_each(${items.editedFields}) WHERE value = 'image')`,
          ),
        )
        .all()
        .flatMap(({ id, imageUrl }) => (imageUrl ? [{ id, imageUrl }] : []));
    },

    setFetchStatus(id, status, error) {
      db.update(items)
        .set({ fetchStatus: status, fetchError: error ?? null })
        .where(byId(id))
        .run();
    },

    // Links the item keeps keep their created_at, which "last used" on tags is based on.
    setTags(itemId, tagIds, createdAt) {
      db.delete(itemTags)
        .where(
          tagIds.length === 0
            ? eq(itemTags.itemId, itemId)
            : and(eq(itemTags.itemId, itemId), notInArray(itemTags.tagId, tagIds)),
        )
        .run();
      if (tagIds.length === 0) return;
      db.insert(itemTags)
        .values(tagIds.map((tagId) => ({ itemId, tagId, createdAt })))
        .onConflictDoNothing()
        .run();
    },

    assignProject(ids, projectId) {
      if (ids.length === 0) return;
      db.update(items)
        .set({ projectId })
        .where(and(byIds(ids), isNull(items.projectId)))
        .run();
    },

    // Trashed items included: undoing a project deletion puts them all back in the project.
    listLiveIdsInProject(projectId) {
      return db
        .select({ id: items.id })
        .from(items)
        .where(and(live, eq(items.projectId, projectId)))
        .all()
        .map((r) => r.id);
    },

    clearProject(ids) {
      if (ids.length === 0) return;
      db.update(items).set({ projectId: null }).where(byIds(ids)).run();
    },

    listIdsInProject(projectId) {
      return db
        .select({ id: items.id })
        .from(items)
        .where(and(eq(items.projectId, projectId), owned))
        .all()
        .map((r) => r.id);
    },

    delete(id) {
      db.delete(items).where(byId(id)).run();
    },
  };
}
