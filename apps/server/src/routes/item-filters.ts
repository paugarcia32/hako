import type { ItemChanges, ItemListFilter, OrganizeChanges } from "@hako/core/items";
import type { ItemListQuery, OrganizeItemsInput, UpdateItemInput } from "@hako/schemas";

export function toItemListFilter({ project, ...query }: ItemListQuery): ItemListFilter {
  if (project === undefined) return query;
  return { ...query, project: project === "none" ? { kind: "none" } : { kind: "id", id: project } };
}

// The HTTP contract says null to clear; core has no null.
export function toItemChanges({ projectId, description, ...input }: UpdateItemInput): ItemChanges {
  const changes: ItemChanges = { ...input };
  if (description !== undefined) changes.description = description ?? "";
  if (projectId !== undefined) {
    changes.project = projectId === null ? { kind: "clear" } : { kind: "set", id: projectId };
  }
  return changes;
}

export function toOrganizeChanges({ projectId, addTags }: OrganizeItemsInput): OrganizeChanges {
  const changes: OrganizeChanges = {};
  if (addTags) changes.addTags = addTags;
  if (projectId !== undefined) {
    changes.project = projectId === null ? { kind: "clear" } : { kind: "set", id: projectId };
  }
  return changes;
}
