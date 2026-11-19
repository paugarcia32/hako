import type {
  ActivityData,
  ItemCountQuery,
  ItemFilter,
  ItemGroupBy,
  ItemListSort,
  ItemRecord,
  ItemRow,
  Repositories,
  SearchText,
} from "@hako/db";
import { hasText, parseQuery, type QueryFilter } from "@hako/query";
import { actorRef } from "../activity/actor-ref.js";
import { fieldChange } from "../activity/field-change.js";
import { recordActivity } from "../activity/record-activity.js";
import { assertLevel } from "../auth/assert-level.js";
import { NotFoundError, ValidationError } from "../errors.js";
import { fetchItemJob } from "../ingestion/fetch-item-job.js";
import { decodeRelevanceCursor, encodeRelevanceCursor } from "../search/relevance-cursor.js";
import { resolveFilters } from "../search/resolve-filters.js";
import { normalizeTagNames } from "../tags/normalize-tag-names.js";
import { resolveTagIds } from "../tags/resolve-tags.js";
import { defaultTitle } from "./default-title.js";
import { decodeCursor, encodeCursor } from "./item-cursor.js";
import { groupOf, toGroupCount } from "./item-groups.js";
import type { ItemListFilter } from "./models/item-list-filter.js";
import type { ItemPage } from "./models/item-page.js";
import type { ItemService } from "./models/item-service.js";
import type { ItemServiceDeps } from "./models/item-service-deps.js";
import { normalizeUrl } from "./normalize-url.js";
import { statusTimestamps } from "./status-timestamps.js";

const defaultPageSize = 50;

function itemNotFound(id: string) {
  return new NotFoundError("item_not_found", "Item not found", { id });
}

function requireItem(repos: Repositories, id: string): ItemRecord {
  const item = repos.items.findById(id);
  if (!item) throw itemNotFound(id);
  return item;
}

function requireProject(repos: Repositories, id: string): void {
  if (!repos.projects.findById(id)) {
    throw new NotFoundError("project_not_found", "Project not found", { id });
  }
}

function toRow({ project, tags: _tags, ...item }: ItemRecord): ItemRow {
  return project ? { ...item, projectId: project.id } : item;
}

function sameList(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function directFilters({ status, project }: ItemListFilter): ItemFilter[] {
  const filters: ItemFilter[] = [];
  if (status) filters.push({ kind: "status", statuses: [status], negated: false });
  if (project?.kind === "id") {
    filters.push({ kind: "project", projectIds: [project.id], negated: false });
  }
  if (project?.kind === "none") filters.push({ kind: "noProject", negated: false });
  return filters;
}

export function createItemService(deps: ItemServiceDeps): ItemService {
  const { store } = deps;

  function search(
    text: SearchText,
    filters: ItemFilter[],
    groupBy: ItemGroupBy,
    limit: number,
    cursor?: string,
  ): ItemPage {
    const offset = cursor ? decodeRelevanceCursor(cursor) : 0;
    const ids = store.search.searchItemIds({ text, filters, groupBy, offset, limit: limit + 1 });
    const pageIds = ids.slice(0, limit);
    const byId = new Map(store.items.findByIds(pageIds).map((item) => [item.id, item]));
    const page: ItemPage = { items: pageIds.flatMap((id) => byId.get(id) ?? []) };
    if (ids.length > limit) page.nextCursor = encodeRelevanceCursor(offset + limit);
    return page;
  }

  function listSorted(
    query: ItemCountQuery,
    sort: ItemListSort,
    groupBy: ItemGroupBy,
    limit: number,
    cursor?: string,
  ): ItemPage {
    const { items, next } = store.items.list({
      ...query,
      sort,
      groupBy,
      ...(cursor && { after: decodeCursor(cursor, sort, groupBy) }),
      limit,
    });
    return next ? { items, nextCursor: encodeCursor(sort, groupBy, next) } : { items };
  }

  function addGroups(page: ItemPage, query: ItemCountQuery, groupBy: ItemGroupBy, first: boolean) {
    if (groupBy === "none") return;
    page.itemGroups = new Map(page.items.map((item) => [item.id, groupOf(item, groupBy)]));
    if (first) {
      page.groups = store.items
        .countGroups(query, groupBy)
        .map((row) => toGroupCount(row, groupBy));
    }
  }

  return {
    create(actor, input) {
      assertLevel(actor, "add");
      const urlNormalized = normalizeUrl(input.url);

      return store.transaction((repos) => {
        const existing = repos.items.findByNormalizedUrl(urlNormalized);
        if (existing) return { item: existing, created: false };

        if (input.projectId) requireProject(repos, input.projectId);
        const tagNames = normalizeTagNames(input.tags ?? []);
        const now = deps.now();
        const row: ItemRow = {
          id: deps.newId(),
          url: input.url.trim(),
          urlNormalized,
          title: defaultTitle(input.url),
          titleSource: "default",
          type: "link",
          status: "inbox",
          source: actorRef(actor),
          fetchStatus: "pending",
          createdAt: now,
          updatedAt: now,
        };
        if (input.projectId) row.projectId = input.projectId;

        repos.items.insert(row);
        repos.items.setTags(row.id, resolveTagIds(repos, deps, tagNames), now);
        deps.enqueue(fetchItemJob(row.id), repos.jobs);

        const data: ActivityData = { url: row.url };
        if (row.projectId) data.projectId = row.projectId;
        if (tagNames.length > 0) data.tags = tagNames;
        recordActivity(repos, deps, {
          actor,
          action: "item.created",
          targetType: "item",
          targetId: row.id,
          data,
        });

        return { item: requireItem(repos, row.id), created: true };
      });
    },

    list(filter) {
      const limit = filter.limit ?? defaultPageSize;
      const parsed = parseQuery(filter.q ?? "");
      const isSearch = hasText(parsed);
      const sort = filter.sort ?? (isSearch ? "relevance" : "newest");
      if (sort === "relevance" && !isSearch) {
        throw new ValidationError("invalid_sort", "Sorting by relevance needs free text", { sort });
      }
      const groupBy = filter.groupBy ?? "none";
      const named: QueryFilter[] =
        filter.tag === undefined
          ? parsed.filters
          : [{ kind: "tag", values: [filter.tag], negated: false }, ...parsed.filters];
      const resolved = resolveFilters(store, named);
      const query: ItemCountQuery = {
        filters: [...directFilters(filter), ...(resolved ?? [])],
        ...(isSearch && { text: parsed.text }),
      };
      const page: ItemPage = !resolved
        ? { items: [] }
        : sort === "relevance"
          ? search(parsed.text, query.filters, groupBy, limit, filter.cursor)
          : listSorted(query, sort, groupBy, limit, filter.cursor);
      if (isSearch) {
        page.snippets = store.search.snippets(
          page.items.map((item) => item.id),
          parsed.text,
        );
      }
      if (resolved) addGroups(page, query, groupBy, filter.cursor === undefined);
      else if (groupBy !== "none" && filter.cursor === undefined) page.groups = [];
      return page;
    },

    get(id) {
      const item = store.items.findById(id);
      if (!item) throw itemNotFound(id);
      return item;
    },

    getWithContent(id) {
      const item = store.items.findById(id);
      if (!item) throw itemNotFound(id);
      const content = store.itemContent.find(id);
      return content ? { item, content } : { item };
    },

    update(actor, id, changes) {
      assertLevel(actor, "reorganize");

      return store.transaction((repos) => {
        const current = requireItem(repos, id);
        const now = deps.now();
        const next = toRow(current);
        const data: ActivityData = {};

        if (changes.title !== undefined && changes.title !== current.title) {
          next.title = changes.title;
          next.titleSource = "user";
          data.title = fieldChange(current.title, changes.title);
        }

        if (changes.status !== undefined && changes.status !== current.status) {
          next.status = changes.status;
          Object.assign(next, statusTimestamps(current, changes.status, now));
          data.status = fieldChange(current.status, changes.status);
        }

        if (changes.project) {
          const to = changes.project.kind === "set" ? changes.project.id : undefined;
          if (to !== current.project?.id) {
            if (to) requireProject(repos, to);
            next.projectId = to;
            data.projectId = fieldChange(current.project?.id, to);
          }
        }

        if (changes.tags) {
          const tagNames = normalizeTagNames(changes.tags);
          if (!sameList(tagNames, current.tags)) {
            repos.items.setTags(id, resolveTagIds(repos, deps, tagNames), now);
            data.tags = fieldChange(current.tags, tagNames);
          }
        }

        if (Object.keys(data).length === 0) return current;

        next.updatedAt = now;
        repos.items.save(next);
        recordActivity(repos, deps, {
          actor,
          action: "item.updated",
          targetType: "item",
          targetId: id,
          data,
        });
        return requireItem(repos, id);
      });
    },

    refetch(actor, id) {
      assertLevel(actor, "reorganize");
      return store.transaction((repos) => {
        const item = requireItem(repos, id);
        repos.items.setFetchStatus(id, "pending");
        deps.enqueue(fetchItemJob(id), repos.jobs);
        recordActivity(repos, deps, {
          actor,
          action: "item.refetch_requested",
          targetType: "item",
          targetId: id,
          data: { url: item.url },
        });
        return requireItem(repos, id);
      });
    },

    delete(actor, id) {
      assertLevel(actor, "reorganize");

      store.transaction((repos) => {
        const item = requireItem(repos, id);
        repos.items.delete(id);
        recordActivity(repos, deps, {
          actor,
          action: "item.deleted",
          targetType: "item",
          targetId: id,
          data: { url: item.url },
        });
      });
    },
  };
}
