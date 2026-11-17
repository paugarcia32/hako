import type { ItemChanges, ItemListFilter } from "@hako/core/items";
import type { ItemListQuery, UpdateItemInput } from "@hako/schemas";

export function toItemListFilter({ project, ...query }: ItemListQuery): ItemListFilter {
  if (project === undefined) return query;
  return { ...query, project: project === "none" ? { kind: "none" } : { kind: "id", id: project } };
}

export function toItemChanges({ projectId, ...input }: UpdateItemInput): ItemChanges {
  if (projectId === undefined) return input;
  return {
    ...input,
    project: projectId === null ? { kind: "clear" } : { kind: "set", id: projectId },
  };
}
