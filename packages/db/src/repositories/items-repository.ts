import { and, desc, eq, inArray, isNull, lt, or, type SQL } from "drizzle-orm";
import type { DbExecutor } from "../models/db-executor.js";
import type { ItemListQuery } from "../models/item-list-query.js";
import type { ItemRecord } from "../models/item-record.js";
import type { ItemsRepository } from "../models/items-repository.js";
import { items, itemTags, projects, tags } from "../schema/items.js";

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

  function filters(query: ItemListQuery): SQL | undefined {
    const conditions: (SQL | undefined)[] = [];
    if (query.status) conditions.push(eq(items.status, query.status));
    if (query.project?.kind === "id") conditions.push(eq(items.projectId, query.project.id));
    if (query.project?.kind === "none") conditions.push(isNull(items.projectId));
    if (query.tag !== undefined) {
      const tagged = db
        .select({ itemId: itemTags.itemId })
        .from(itemTags)
        .innerJoin(tags, eq(itemTags.tagId, tags.id))
        .where(eq(tags.name, query.tag));
      conditions.push(inArray(items.id, tagged));
    }
    if (query.after) {
      const { createdAt, id } = query.after;
      conditions.push(
        or(lt(items.createdAt, createdAt), and(eq(items.createdAt, createdAt), lt(items.id, id))),
      );
    }
    return and(...conditions);
  }

  return {
    findById(id) {
      return toRecords(selectItems(eq(items.id, id)).all())[0];
    },

    findByNormalizedUrl(urlNormalized) {
      return toRecords(selectItems(eq(items.urlNormalized, urlNormalized)).all())[0];
    },

    list(query) {
      const rows = selectItems(filters(query))
        .orderBy(desc(items.createdAt), desc(items.id))
        .limit(query.limit)
        .all();
      return toRecords(rows);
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
