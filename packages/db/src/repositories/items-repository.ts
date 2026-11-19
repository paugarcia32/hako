import { and, count, countDistinct, eq, inArray, type SQL, sql } from "drizzle-orm";
import type { DbExecutor } from "../models/db-executor.js";
import type { ItemCountQuery } from "../models/item-count-query.js";
import { type ItemGroupCount, noProjectGroupKey } from "../models/item-group-count.js";
import type { ItemRecord } from "../models/item-record.js";
import type { ItemsRepository } from "../models/items-repository.js";
import { items, itemTags, projects, tags } from "../schema/items.js";
import { itemFilterConditions } from "./item-filter-condition.js";
import {
  afterCursor,
  cursorKey,
  groupColumns,
  listColumns,
  orderBy,
  parseCursorKey,
} from "./item-order.js";
import { textMatchConditions } from "./text-match.js";

const itemWithProject = { item: items, projectName: projects.name };

export function createItemsRepository(db: DbExecutor): ItemsRepository {
  function selectItems(where: SQL | undefined) {
    return db
      .select(itemWithProject)
      .from(items)
      .leftJoin(projects, eq(items.projectId, projects.id))
      .where(where);
  }

  function tagsByItem(itemIds: string[]): Map<string, string[]> {
    const byItem = new Map<string, string[]>();
    if (itemIds.length === 0) return byItem;
    const rows = db
      .select({ itemId: itemTags.itemId, name: tags.name })
      .from(itemTags)
      .innerJoin(tags, eq(itemTags.tagId, tags.id))
      .where(inArray(itemTags.itemId, itemIds))
      .orderBy(tags.name)
      .all();
    for (const { itemId, name } of rows) {
      byItem.set(itemId, [...(byItem.get(itemId) ?? []), name]);
    }
    return byItem;
  }

  function toRecords(rows: { item: typeof items.$inferSelect; projectName: string | null }[]) {
    const tagMap = tagsByItem(rows.map((r) => r.item.id));
    return rows.map(({ item, projectName }): ItemRecord => {
      const record: ItemRecord = {
        id: item.id,
        url: item.url,
        urlNormalized: item.urlNormalized,
        title: item.title,
        titleSource: item.titleSource,
        type: item.type,
        status: item.status,
        tags: tagMap.get(item.id) ?? [],
        source: item.source,
        fetchStatus: item.fetchStatus,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
      };
      if (item.description) record.description = item.description;
      if (item.siteName) record.siteName = item.siteName;
      if (item.faviconUrl) record.faviconUrl = item.faviconUrl;
      if (item.imageUrl) record.imageUrl = item.imageUrl;
      if (item.lang) record.lang = item.lang;
      if (item.fetchError) record.fetchError = item.fetchError;
      if (item.fetchedAt) record.fetchedAt = item.fetchedAt;
      if (item.projectId && projectName !== null) {
        record.project = { id: item.projectId, name: projectName };
      }
      if (item.readAt) record.readAt = item.readAt;
      if (item.archivedAt) record.archivedAt = item.archivedAt;
      return record;
    });
  }

  // Undefined when the free text has nothing searchable: nothing can match.
  function where({ filters, text }: ItemCountQuery): SQL[] | undefined {
    const textConditions = text ? textMatchConditions(text) : [];
    if (!textConditions) return undefined;
    const filterCondition = itemFilterConditions(db, filters);
    return filterCondition ? [filterCondition, ...textConditions] : textConditions;
  }

  return {
    findById(id) {
      return toRecords(selectItems(eq(items.id, id)).all())[0];
    },

    findByIds(ids) {
      if (ids.length === 0) return [];
      return toRecords(selectItems(inArray(items.id, ids)).all());
    },

    findByNormalizedUrl(urlNormalized) {
      return toRecords(selectItems(eq(items.urlNormalized, urlNormalized)).all())[0];
    },

    list(query) {
      const conditions = where(query);
      if (!conditions) return { items: [] };
      const columns = listColumns(query.sort, query.groupBy);
      if (query.after) conditions.push(afterCursor(columns, query.after) ?? sql`0`);
      const rows = db
        .select({ ...itemWithProject, key: cursorKey(columns) })
        .from(items)
        .leftJoin(projects, eq(items.projectId, projects.id))
        .where(and(...conditions))
        .orderBy(orderBy(columns))
        .limit(query.limit + 1)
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
          .select({ n: countDistinct(items.id) })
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
        .where(eq(items.fetchStatus, status))
        .orderBy(items.createdAt)
        .all()
        .map((r) => r.id);
    },

    insert(row) {
      db.insert(items).values(row).run();
    },

    save(row) {
      db.update(items)
        .set({
          title: row.title,
          titleSource: row.titleSource,
          status: row.status,
          projectId: row.projectId ?? null,
          updatedAt: row.updatedAt,
          readAt: row.readAt ?? null,
          archivedAt: row.archivedAt ?? null,
        })
        .where(eq(items.id, row.id))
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
          faviconUrl: result.faviconUrl ?? null,
          imageUrl: result.imageUrl ?? null,
          lang: result.lang ?? null,
          fetchStatus: "ok",
          fetchError: null,
          fetchedAt: result.fetchedAt,
          updatedAt: result.updatedAt,
        })
        .where(eq(items.id, id))
        .run();
    },

    setFetchStatus(id, status, error) {
      db.update(items)
        .set({ fetchStatus: status, fetchError: error ?? null })
        .where(eq(items.id, id))
        .run();
    },

    setTags(itemId, tagIds, createdAt) {
      db.delete(itemTags).where(eq(itemTags.itemId, itemId)).run();
      if (tagIds.length === 0) return;
      db.insert(itemTags)
        .values(tagIds.map((tagId) => ({ itemId, tagId, createdAt })))
        .run();
    },

    delete(id) {
      db.delete(items).where(eq(items.id, id)).run();
    },
  };
}
