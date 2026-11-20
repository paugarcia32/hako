import { eq, inArray, type SQL, sql } from "drizzle-orm";
import type { DbExecutor } from "../models/db-executor.js";
import type { ItemRecord } from "../models/item-record.js";
import type { ItemSelectRow } from "../models/item-select-row.js";
import type { ItemTags } from "../models/item-tags.js";
import { feeds } from "../schema/feeds.js";
import { items, itemTags, projects, tags } from "../schema/items.js";

export const itemWithProject = {
  item: items,
  projectName: projects.name,
  projectColor: projects.color,
  projectIcon: projects.icon,
  sourceFeedTitle: sql<string | null>`coalesce(${feeds.customTitle}, ${feeds.title})`,
};

export function createItemReader(db: DbExecutor) {
  function select(where: SQL | undefined) {
    return db
      .select(itemWithProject)
      .from(items)
      .leftJoin(projects, eq(items.projectId, projects.id))
      .leftJoin(feeds, eq(items.sourceFeedId, feeds.id))
      .where(where);
  }

  function tagsByItem(itemIds: string[]): Map<string, ItemTags> {
    const byItem = new Map<string, ItemTags>();
    if (itemIds.length === 0) return byItem;
    const rows = db
      .select({ itemId: itemTags.itemId, name: tags.name, status: tags.status })
      .from(itemTags)
      .innerJoin(tags, eq(itemTags.tagId, tags.id))
      .where(inArray(itemTags.itemId, itemIds))
      .orderBy(tags.nameKey)
      .all();
    for (const { itemId, name, status } of rows) {
      const entry = byItem.get(itemId) ?? { tags: [], suggestedTags: [] };
      entry.tags.push(name);
      if (status === "suggested") entry.suggestedTags.push(name);
      byItem.set(itemId, entry);
    }
    return byItem;
  }

  function toRecords(rows: ItemSelectRow[]): ItemRecord[] {
    const tagMap = tagsByItem(rows.map((r) => r.item.id));
    return rows.map(
      ({ item, projectName, projectColor, projectIcon, sourceFeedTitle }): ItemRecord => {
        const record: ItemRecord = {
          id: item.id,
          url: item.url,
          urlNormalized: item.urlNormalized,
          title: item.title,
          titleSource: item.titleSource,
          editedFields: item.editedFields,
          type: item.type,
          status: item.status,
          tags: tagMap.get(item.id)?.tags ?? [],
          suggestedTags: tagMap.get(item.id)?.suggestedTags ?? [],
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
        if (item.fetchedVia) record.fetchedVia = item.fetchedVia;
        if (item.fetchTried) record.fetchTried = item.fetchTried;
        if (item.fetchedAt) record.fetchedAt = item.fetchedAt;
        if (item.projectId && projectName !== null) {
          record.project = {
            id: item.projectId,
            name: projectName,
            color: projectColor ?? "neutral",
            icon: projectIcon ?? "dot",
          };
        }
        if (item.sourceFeedId && sourceFeedTitle !== null) {
          record.sourceFeed = { id: item.sourceFeedId, title: sourceFeedTitle };
        }
        if (item.readAt) record.readAt = item.readAt;
        if (item.archivedAt) record.archivedAt = item.archivedAt;
        return record;
      },
    );
  }

  return { select, toRecords };
}
