import {
  apiKeyRefPrefix,
  type ItemFilter,
  type ItemType,
  itemTypes,
  type Repositories,
  type SourceMatch,
} from "@hako/db";
import { agentSource, type QueryFilter, userSource } from "@hako/query";
import { apiKeyRef } from "../activity/actor-ref.js";
import { normalizeTagName } from "../tags/normalize-tag-names.js";

function isItemType(value: string): value is ItemType {
  return itemTypes.some((type) => type === value);
}

function resolveSources(repos: Repositories, values: string[]): SourceMatch[] {
  const sources: SourceMatch[] = [];
  const keyNames: string[] = [];
  for (const value of values) {
    const lower = value.toLowerCase();
    if (lower === userSource) sources.push({ kind: "exact", value: userSource });
    else if (lower === agentSource) sources.push({ kind: "prefix", value: apiKeyRefPrefix });
    else keyNames.push(value);
  }
  for (const key of repos.apiKeys.findByNames(keyNames)) {
    sources.push({ kind: "exact", value: apiKeyRef(key.id) });
  }
  return sources;
}

// Values that name nothing are dropped: a positive filter left empty matches nothing ("none"),
// a negated one excludes nothing (undefined).
function resolveFilter(repos: Repositories, filter: QueryFilter): ItemFilter | "none" | undefined {
  const { negated } = filter;
  const orNone = <T extends ItemFilter>(found: unknown[], resolved: T) =>
    found.length > 0 ? resolved : negated ? undefined : "none";
  switch (filter.kind) {
    case "tag": {
      const tagIds = repos.tags.findByNames(filter.values.map(normalizeTagName)).map((t) => t.id);
      return orNone(tagIds, { kind: "tag", tagIds, negated });
    }
    case "project": {
      const projectIds = filter.values.flatMap((name) => repos.projects.findByName(name)?.id ?? []);
      return orNone(projectIds, { kind: "project", projectIds: [...new Set(projectIds)], negated });
    }
    case "source": {
      const sources = resolveSources(repos, filter.values);
      return orNone(sources, { kind: "source", sources, negated });
    }
    case "import": {
      const importIds = filter.values.flatMap((id) => repos.imports.findById(id)?.id ?? []);
      return orNone(importIds, { kind: "import", importIds: [...new Set(importIds)], negated });
    }
    case "type": {
      const types = filter.values.filter(isItemType);
      return orNone(types, { kind: "type", types, negated });
    }
    case "status":
      return { kind: "status", statuses: filter.values, negated };
    default:
      return filter;
  }
}

// Returns undefined when a filter can match nothing (it only names unknown tags, projects…).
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
