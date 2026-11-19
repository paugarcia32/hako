import type { Repositories, TagLink, TagRecord } from "@hako/db";
import type { DeletedTagData } from "./models/deleted-tag-data.js";

export function tagSnapshot(repos: Repositories, tag: TagRecord): DeletedTagData & { id: string } {
  const data: DeletedTagData & { id: string } = {
    id: tag.id,
    name: tag.name,
    createdBy: tag.createdBy,
    status: tag.status,
    createdAt: tag.createdAt.toISOString(),
    links: repos.tags.listLinks(tag.id).map((l) => ({
      itemId: l.itemId,
      createdAt: l.createdAt.toISOString(),
    })),
  };
  if (tag.description) data.description = tag.description;
  return data;
}

export function restoreTag(repos: Repositories, id: string, data: DeletedTagData, now: Date): void {
  const tag: TagRecord = {
    id,
    name: data.name,
    createdBy: data.createdBy,
    status: data.status,
    createdAt: new Date(data.createdAt),
    updatedAt: now,
  };
  if (data.description) tag.description = data.description;
  repos.tags.insert(tag);
  repos.tags.insertLinks(
    id,
    data.links.map((l): TagLink => ({ itemId: l.itemId, createdAt: new Date(l.createdAt) })),
  );
}
