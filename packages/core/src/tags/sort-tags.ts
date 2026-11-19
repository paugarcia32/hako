import { tagNameKey } from "@hako/db";
import type { TagListFilter, TagListSort } from "@hako/schemas";
import type { TagDetails } from "./models/tag-details.js";

function byKey(a: TagDetails, b: TagDetails): number {
  const ka = tagNameKey(a.name);
  const kb = tagNameKey(b.name);
  return ka < kb ? -1 : ka > kb ? 1 : 0;
}

const comparators: Record<TagListSort, (a: TagDetails, b: TagDetails) => number> = {
  most_used: (a, b) => b.itemCount - a.itemCount,
  name: () => 0,
  recently_used: (a, b) => (b.lastUsedAt?.getTime() ?? -1) - (a.lastUsedAt?.getTime() ?? -1),
  newest: (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
};

const filters: Record<TagListFilter, (tag: TagDetails) => boolean> = {
  all: () => true,
  unused: (tag) => tag.itemCount === 0,
  agents: (tag) => tag.creator.kind === "apiKey",
};

export function filterAndSortTags(
  tags: TagDetails[],
  filter: TagListFilter,
  sort: TagListSort,
): TagDetails[] {
  const compare = comparators[sort];
  return tags.filter(filters[filter]).sort((a, b) => compare(a, b) || byKey(a, b));
}
