import type { SmartViewRecord } from "@hako/db";
import { parseQuery, type QueryFilter, serializeQuery } from "@hako/query";
import { recordActivity } from "../activity/record-activity.js";
import type { OperationScope } from "../operations/models/operation-scope.js";
import type { PlannedRewrite } from "./models/planned-rewrite.js";
import type { QueryRewrite } from "./models/query-rewrite.js";

function renameValues(values: string[], { from, to }: QueryRewrite): string[] {
  const keys = new Set(from.map((f) => f.toLowerCase()));
  const renamed = values.map((v) => (keys.has(v.toLowerCase()) ? to : v));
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

export function planSmartViewRewrites(
  views: SmartViewRecord[],
  change: QueryRewrite,
): PlannedRewrite[] {
  return views.flatMap((view) => {
    const parsed = parseQuery(view.query);
    const query = serializeQuery({
      ...parsed,
      filters: parsed.filters.map((f) => rewriteFilter(f, change)),
    });
    return query === view.query ? [] : [{ view, query }];
  });
}

// Runs inside the transaction of the rename or merge, so views never point to the old name.
export function rewriteSmartViews(op: OperationScope, change: QueryRewrite): void {
  const { repos, runtime } = op;
  for (const { view, query } of planSmartViewRewrites(repos.smartViews.list(), change)) {
    repos.smartViews.save({ ...view, query, updatedAt: runtime.now() });
    recordActivity(op, {
      action: "smart_view.updated",
      targetKind: "smart_view",
      targetId: view.id,
      data: { query: { from: view.query, to: query }, reason: change.reason },
    });
  }
}
