import { performance } from "node:perf_hooks";
import type { ActivityData, Repositories, SmartViewRecord } from "@hako/db";
import { hasText, isEmptyQuery, parseQuery, serializeQuery } from "@hako/query";
import type { ItemSort } from "@hako/schemas";
import { fieldChange } from "../activity/field-change.js";
import { recordActivity } from "../activity/record-activity.js";
import { assertLevel } from "../auth/assert-level.js";
import { ConflictError, NotFoundError, ValidationError } from "../errors.js";
import type { OperationScope } from "../operations/models/operation-scope.js";
import { withOperation } from "../operations/with-operation.js";
import { resolveFilters } from "../search/resolve-filters.js";
import { defaultSmartViews } from "./default-smart-views.js";
import { findBrokenRefs } from "./find-broken-refs.js";
import type { SmartViewDetails } from "./models/smart-view-details.js";
import type { SmartViewService } from "./models/smart-view-service.js";
import type { SmartViewServiceDeps } from "./models/smart-view-service-deps.js";

const slowCountMs = 200;
const editableFields = ["name", "query", "icon", "color", "layout", "sort", "groupBy"] as const;

function requireView(repos: Repositories, id: string): SmartViewRecord {
  const view = repos.smartViews.findById(id);
  if (!view) throw new NotFoundError("smart_view_not_found", "Smart view not found", { id });
  return view;
}

function assertNameFree(repos: Repositories, name: string, exceptId?: string): void {
  const taken = repos.smartViews.findByName(name);
  if (taken && taken.id !== exceptId) {
    throw new ConflictError(
      "smart_view_exists",
      `A smart view named "${taken.name}" already exists`,
      { id: taken.id },
    );
  }
}

function normalizeViewQuery(input: string): string {
  const parsed = parseQuery(input);
  if (isEmptyQuery(parsed)) {
    throw new ValidationError(
      "smart_view_empty_query",
      "A smart view needs at least one filter or search term",
    );
  }
  return serializeQuery(parsed);
}

function assertSortFits(sort: ItemSort, query: string): void {
  if (sort === "relevance" && !hasText(parseQuery(query))) {
    throw new ValidationError(
      "smart_view_invalid_sort",
      "Sorting by relevance needs free text in the query",
      { sort },
    );
  }
}

function withRefs(repos: Repositories, view: SmartViewRecord): SmartViewDetails {
  return { ...view, brokenRefs: findBrokenRefs(repos, view.query) };
}

function countView(repos: Repositories, query: string): number {
  const parsed = parseQuery(query);
  const filters = resolveFilters(repos, parsed.filters);
  if (!filters) return 0;
  return repos.items.count({ filters, ...(hasText(parsed) && { text: parsed.text }) });
}

export function createSmartViewService(deps: SmartViewServiceDeps): SmartViewService {
  const { store } = deps;

  function insertView(op: OperationScope, view: SmartViewRecord): void {
    op.repos.smartViews.insert(view);
    recordActivity(op, {
      action: "smart_view.created",
      targetType: "smart_view",
      targetId: view.id,
      data: { name: view.name, query: view.query },
    });
  }

  return {
    list() {
      return store.transaction((repos) => repos.smartViews.list().map((v) => withRefs(repos, v)));
    },

    get(id) {
      return store.transaction((repos) => withRefs(repos, requireView(repos, id)));
    },

    create(actor, input) {
      assertLevel(actor, "reorganize");
      return withOperation(deps, actor, `Created view ${input.name.trim()}`, (op) => {
        const { repos } = op;
        const name = input.name.trim();
        assertNameFree(repos, name);
        const query = normalizeViewQuery(input.query);
        const sort = input.sort ?? "newest";
        assertSortFits(sort, query);
        const now = deps.now();
        const view: SmartViewRecord = {
          id: deps.newId(),
          name,
          query,
          icon: input.icon ?? "filter",
          color: input.color ?? "neutral",
          layout: input.layout ?? "list",
          sort,
          groupBy: input.groupBy ?? "none",
          position: repos.smartViews.nextPosition(),
          createdAt: now,
          updatedAt: now,
        };
        insertView(op, view);
        return withRefs(repos, view);
      });
    },

    update(actor, id, input) {
      assertLevel(actor, "reorganize");
      return withOperation(deps, actor, "Edited view", (op) => {
        const { repos } = op;
        const current = requireView(repos, id);
        op.setLabel(`Edited view ${current.name}`);
        const next: SmartViewRecord = { ...current };
        if (input.name !== undefined) {
          next.name = input.name.trim();
          if (next.name !== current.name) assertNameFree(repos, next.name, id);
        }
        if (input.query !== undefined) next.query = normalizeViewQuery(input.query);
        if (input.icon !== undefined) next.icon = input.icon;
        if (input.color !== undefined) next.color = input.color;
        if (input.layout !== undefined) next.layout = input.layout;
        if (input.groupBy !== undefined) next.groupBy = input.groupBy;
        if (input.sort !== undefined) {
          assertSortFits(input.sort, next.query);
          next.sort = input.sort;
        } else if (next.sort === "relevance" && !hasText(parseQuery(next.query))) {
          // The user edited the filters, not the sort: fall back instead of failing.
          next.sort = "newest";
        }

        const data: ActivityData = {};
        for (const field of editableFields) {
          if (next[field] !== current[field])
            data[field] = fieldChange(current[field], next[field]);
        }
        if (Object.keys(data).length === 0) return withRefs(repos, current);
        next.updatedAt = deps.now();
        repos.smartViews.save(next);
        recordActivity(op, {
          action: "smart_view.updated",
          targetType: "smart_view",
          targetId: id,
          data,
        });
        return withRefs(repos, next);
      });
    },

    delete(actor, id) {
      assertLevel(actor, "reorganize");
      withOperation(deps, actor, "Deleted view", (op) => {
        const { repos } = op;
        const view = requireView(repos, id);
        op.setLabel(`Deleted view ${view.name}`);
        repos.smartViews.delete(id);
        recordActivity(op, {
          action: "smart_view.deleted",
          targetType: "smart_view",
          targetId: id,
          data: {
            name: view.name,
            query: view.query,
            icon: view.icon,
            color: view.color,
            layout: view.layout,
            sort: view.sort,
            groupBy: view.groupBy,
            position: view.position,
            createdAt: view.createdAt.toISOString(),
          },
        });
      });
    },

    reorder(actor, ids) {
      assertLevel(actor, "reorganize");
      return withOperation(deps, actor, "Reordered views", (op) => {
        const { repos } = op;
        const current = repos.smartViews.list().map((v) => v.id);
        const sameSet =
          ids.length === current.length &&
          new Set(ids).size === ids.length &&
          current.every((id) => ids.includes(id));
        if (!sameSet) {
          throw new ValidationError(
            "smart_view_invalid_order",
            "The order must list every smart view exactly once",
            { expected: current.length, received: ids.length },
          );
        }
        if (ids.join(",") !== current.join(",")) {
          repos.smartViews.setPositions(ids, deps.now());
          recordActivity(op, {
            action: "smart_view.reordered",
            targetType: "smart_view",
            targetId: "order",
            data: { ids: fieldChange(current, ids) },
          });
        }
        return repos.smartViews.list().map((v) => withRefs(repos, v));
      });
    },

    counts(log) {
      return store.transaction((repos) => {
        const counts: Record<string, number> = {};
        const started = performance.now();
        for (const view of repos.smartViews.list()) {
          const viewStarted = performance.now();
          counts[view.id] = countView(repos, view.query);
          const durationMs = Math.round(performance.now() - viewStarted);
          if (durationMs > slowCountMs) {
            log.warn({ smartViewId: view.id, durationMs }, "slow smart view count");
          }
        }
        log.debug(
          {
            views: Object.keys(counts).length,
            durationMs: Math.round(performance.now() - started),
          },
          "smart view counts computed",
        );
        return counts;
      });
    },

    seedDefaults(actor) {
      withOperation(deps, actor, "Added the default views", (op) => {
        const { repos } = op;
        if (repos.smartViews.list().length > 0) return;
        const now = deps.now();
        defaultSmartViews.forEach((preset, position) => {
          insertView(op, {
            id: deps.newId(),
            name: preset.name,
            query: normalizeViewQuery(preset.query),
            icon: preset.icon,
            color: "neutral",
            layout: "list",
            sort: "newest",
            groupBy: "none",
            position,
            createdAt: now,
            updatedAt: now,
          });
        });
      });
    },
  };
}
