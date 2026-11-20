import type { ItemCountQuery, ItemFilter, ItemGroupBy, ItemListSort, SearchText } from "@hako/db";
import { tagNameKey } from "@hako/db";
import { hasText, parseQuery, type QueryFilter } from "@hako/query";
import { recordActivity } from "../activity/record-activity.js";
import { assertLevel } from "../auth/assert-level.js";
import { NotFoundError, ValidationError } from "../errors.js";
import { fetchItemJob, fetchItemJobType } from "../ingestion/fetch-item-job.js";
import { countLabel, quote } from "../operations/quote.js";
import { withOperation } from "../operations/with-operation.js";
import { decodeRelevanceCursor, encodeRelevanceCursor } from "../search/relevance-cursor.js";
import { resolveFilters } from "../search/resolve-filters.js";
import { normalizeTagNames } from "../tags/normalize-tag-names.js";
import { decodeCursor, encodeCursor } from "./item-cursor.js";
import { groupOf, toGroupCount } from "./item-groups.js";
import { itemUpdateLabel } from "./item-labels.js";
import type { ItemListFilter } from "./models/item-list-filter.js";
import type { ItemPage } from "./models/item-page.js";
import type { ItemRevision } from "./models/item-revision.js";
import type { ItemService } from "./models/item-service.js";
import type { ItemServiceDeps } from "./models/item-service-deps.js";
import type { ItemWithContent } from "./models/item-with-content.js";
import { requireLiveItem, reviseItem } from "./revise-item.js";
import { saveUrl } from "./save-url.js";

const defaultPageSize = 50;

function itemNotFound(id: string) {
  return new NotFoundError("item_not_found", "Item not found", { id });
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
      return withOperation(deps, actor, `Saved ${quote(input.url.trim())}`, (op) =>
        saveUrl(op, deps.enqueue, input),
      );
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
      const found: ItemWithContent = { item };
      const content = store.itemContent.find(id);
      if (content) found.content = content;
      const fetchJob = store.jobs.latestForTarget(fetchItemJobType, "item", id);
      if (fetchJob) found.fetchJob = fetchJob;
      return found;
    },

    update(actor, id, changes) {
      assertLevel(actor, "reorganize");

      return withOperation(deps, actor, "Edited item", (op) => {
        const current = requireLiveItem(op.repos, id);
        const revision: ItemRevision = {};
        if (changes.title !== undefined) revision.title = changes.title;
        if (changes.status !== undefined) revision.status = changes.status;
        if (changes.project) revision.project = changes.project;
        if (changes.tags) {
          const keys = new Set(normalizeTagNames(changes.tags).map(tagNameKey));
          revision.addTags = changes.tags;
          revision.removeTags = current.tags.filter((t) => !keys.has(tagNameKey(t)));
        }
        const { item, data } = reviseItem(op, current, revision);
        op.setLabel(itemUpdateLabel(current, item, data));
        return item;
      });
    },

    refetch(actor, id) {
      assertLevel(actor, "reorganize");
      return withOperation(deps, actor, "Refetched item", (op) => {
        const { repos } = op;
        const item = requireLiveItem(repos, id);
        op.setLabel(`Refetched ${quote(item.title)}`);
        repos.items.setFetchStatus(id, "pending");
        deps.enqueue(fetchItemJob(id), repos.jobs);
        recordActivity(op, {
          action: "item.refetch_requested",
          targetType: "item",
          targetId: id,
          data: { url: item.url },
        });
        return requireLiveItem(repos, id);
      });
    },

    refetchMany(actor, ids) {
      assertLevel(actor, "reorganize");
      return withOperation(deps, actor, "Fetched items again", (op) => {
        const { repos } = op;
        const refetched: string[] = [];
        const ignored: string[] = [];
        for (const id of new Set(ids)) {
          const item = repos.items.findById(id);
          if (!item) {
            ignored.push(id);
            continue;
          }
          repos.items.setFetchStatus(id, "pending");
          deps.enqueue(fetchItemJob(id), repos.jobs);
          recordActivity(op, {
            action: "item.refetch_requested",
            targetType: "item",
            targetId: id,
            data: { url: item.url },
          });
          refetched.push(id);
        }
        op.setLabel(`Fetching ${countLabel(refetched.length, "item")} again`);
        return { refetched, ignored };
      });
    },
  };
}
