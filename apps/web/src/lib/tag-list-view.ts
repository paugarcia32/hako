import type { MergePreview, TagListFilter, TagSummary } from "@hako/schemas";
import { plural } from "./tag-labels.js";

export function selectedItemCount(tags: TagSummary[]): number {
  return tags.reduce((sum, tag) => sum + tag.itemCount, 0);
}

export function tagFilterCounts(tags: TagSummary[]): Record<TagListFilter, number> {
  return {
    all: tags.length,
    unused: tags.filter((tag) => tag.itemCount === 0).length,
    agents: tags.filter((tag) => tag.createdBy.kind === "apiKey").length,
  };
}

export function filterTagsByText(tags: TagSummary[], text: string): TagSummary[] {
  const query = text.trim().toLowerCase();
  if (!query) return tags;
  return tags.filter((tag) => tag.name.toLowerCase().includes(query));
}

export function showingLabel(shown: number, total: number): string | undefined {
  return shown < total ? `Showing ${shown} of ${total}` : undefined;
}

export function quoted(name: string): string {
  return `“${name}”`;
}

function nameList(names: string[]): string {
  const quotedNames = names.map(quoted);
  const last = quotedNames.pop();
  if (!last) return "";
  return quotedNames.length === 0 ? last : `${quotedNames.join(", ")} and ${last}`;
}

export function renameConflictText(
  tag: TagSummary,
  existing: { name: string },
): { taken: string; offer: string } {
  return {
    taken: `A tag named ${quoted(existing.name)} already exists.`,
    offer: `Merge ${quoted(tag.name)} into it instead? Its ${plural(tag.itemCount, "item")} ${tag.itemCount === 1 ? "gets" : "get"} ${quoted(existing.name)}.`,
  };
}

export function mergeSummary(
  sources: TagSummary[],
  target: TagSummary,
  preview: MergePreview,
): { gaining: string; gets: string; deleted: string; smartViews: string | undefined } {
  const { itemsGaining, itemsAlreadyHaving, smartViewsUpdated } = preview;
  const already = itemsAlreadyHaving > 0 ? ` ${itemsAlreadyHaving} already had it.` : "";
  const keeps = target.description ? ` ${quoted(target.name)} keeps its description.` : "";
  return {
    gaining: plural(itemsGaining, "item"),
    gets: ` ${itemsGaining === 1 ? "gets" : "get"} ${quoted(target.name)}.${already}`,
    deleted: `${nameList(sources.map((source) => source.name))} ${sources.length === 1 ? "is" : "are"} deleted.${keeps}`,
    smartViews:
      smartViewsUpdated.length > 0
        ? `${plural(smartViewsUpdated.length, "smart view")} will be updated.`
        : undefined,
  };
}
