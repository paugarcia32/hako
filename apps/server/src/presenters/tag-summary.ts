import type { TagDetails, TagDuplicatePair } from "@hako/core/tags";
import type { TagDuplicate, TagSummary } from "@hako/schemas";

export function toTagSummary(tag: TagDetails): TagSummary {
  const summary: TagSummary = {
    id: tag.id,
    name: tag.name,
    createdBy: tag.creator,
    status: tag.status,
    itemCount: tag.itemCount,
    createdAt: tag.createdAt.toISOString(),
  };
  if (tag.description) summary.description = tag.description;
  if (tag.lastUsedAt) summary.lastUsedAt = tag.lastUsedAt.toISOString();
  return summary;
}

export function toTagDuplicate({ from, to, reason }: TagDuplicatePair<TagDetails>): TagDuplicate {
  return { from: toTagSummary(from), to: toTagSummary(to), reason };
}
