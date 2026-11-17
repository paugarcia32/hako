import type { ItemFilter, Repositories } from "@hako/db";
import type { QueryFilter } from "@hako/query";
import { normalizeTagName } from "../tags/normalize-tag-names.js";

function resolveFilter(repos: Repositories, filter: QueryFilter): ItemFilter | "none" | undefined {
  const { negated } = filter;
  switch (filter.kind) {
    case "tag": {
      const tag = repos.tags.findByNames([normalizeTagName(filter.name)])[0];
      if (tag) return { kind: "tag", tagId: tag.id, negated };
      return negated ? undefined : "none";
    }
    case "project": {
      const project = repos.projects.findByName(filter.name);
      if (project) return { kind: "project", projectId: project.id, negated };
      return negated ? undefined : "none";
    }
    default:
      return filter;
  }
}

// Returns undefined when a filter names a tag or project that doesn't exist: nothing can match.
export function resolveFilters(
  repos: Repositories,
  filters: QueryFilter[],
): ItemFilter[] | undefined {
  const resolved: ItemFilter[] = [];
  for (const filter of filters) {
    const result = resolveFilter(repos, filter);
    if (result === "none") return undefined;
    if (result) resolved.push(result);
  }
  return resolved;
}
