import type { ItemRecord } from "@hako/db";
import type { ItemSummary } from "@hako/schemas";

export function toItemSummary(item: ItemRecord): ItemSummary {
  const summary: ItemSummary = {
    id: item.id,
    url: item.url,
    title: item.title,
    type: item.type,
    status: item.status,
    tags: item.tags,
    source: item.source,
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
  };
  if (item.project) summary.project = item.project;
  if (item.readAt) summary.readAt = item.readAt.toISOString();
  if (item.archivedAt) summary.archivedAt = item.archivedAt.toISOString();
  return summary;
}
