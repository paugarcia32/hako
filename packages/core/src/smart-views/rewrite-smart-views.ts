import type { Repositories } from "@hako/db";
import { parseQuery, type QueryFilter, serializeQuery } from "@hako/query";
import { recordActivity } from "../activity/record-activity.js";
import type { Actor } from "../auth/models/actor.js";
import type { RuntimeDeps } from "../common/models/runtime-deps.js";
import type { QueryRewrite } from "./models/query-rewrite.js";

function renameValues(values: string[], { from, to }: QueryRewrite): string[] {
  const renamed = values.map((v) => (v.toLowerCase() === from.toLowerCase() ? to : v));
  return renamed.filter(
    (v, i) => renamed.findIndex((other) => other.toLowerCase() === v.toLowerCase()) === i,
  );
}

function rewriteFilter(filter: QueryFilter, change: QueryRewrite): QueryFilter {
  if (filter.kind === "tag" && change.key === "tag") {
    return { ...filter, values: renameValues(filter.values, change) };
  }
  if (filter.kind === "project" && change.key === "project") {
    return { ...filter, values: renameValues(filter.values, change) };
  }
  return filter;
}

// Runs inside the transaction of the rename or merge, so views never point to the old name.
export function rewriteSmartViews(
  repos: Repositories,
  runtime: RuntimeDeps,
  actor: Actor,
  change: QueryRewrite,
): void {
  for (const view of repos.smartViews.list()) {
    const parsed = parseQuery(view.query);
    const query = serializeQuery({
      ...parsed,
      filters: parsed.filters.map((f) => rewriteFilter(f, change)),
    });
    if (query === view.query) continue;
    repos.smartViews.save({ ...view, query, updatedAt: runtime.now() });
    recordActivity(repos, runtime, {
      actor,
      action: "smart_view.updated",
      targetType: "smart_view",
      targetId: view.id,
      data: { query: { from: view.query, to: query }, reason: change.reason },
    });
  }
}
