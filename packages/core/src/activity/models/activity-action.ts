export const activityActions = [
  "item.created",
  "item.updated",
  "item.refetch_requested",
  "item.deleted",
  "item.restored",
  "trash.purged",
  "project.created",
  "project.renamed",
  "project.updated",
  "project.deleted",
  "tag.created",
  "tag.renamed",
  "tag.updated",
  "tag.deleted",
  "smart_view.created",
  "smart_view.updated",
  "smart_view.deleted",
  "smart_view.reordered",
  "settings.updated",
] as const;

export type ActivityAction = (typeof activityActions)[number];
