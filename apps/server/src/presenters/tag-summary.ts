import type { TagWithCount } from "@hako/db";
import type { TagSummary } from "@hako/schemas";

export function toTagSummary(tag: TagWithCount): TagSummary {
  const summary: TagSummary = {
    id: tag.id,
    name: tag.name,
    itemCount: tag.itemCount,
    createdAt: tag.createdAt.toISOString(),
  };
  if (tag.description) summary.description = tag.description;
  return summary;
}
