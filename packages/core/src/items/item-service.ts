import type {
  ActivityData,
  ItemCountQuery,
  ItemFilter,
  ItemGroupBy,
  ItemListSort,
  ItemRow,
  SearchText,
} from "@hako/db";
import { tagNameKey } from "@hako/db";
import { hasText, parseQuery, type QueryFilter } from "@hako/query";
import { actorRef } from "../activity/actor-ref.js";
import { recordActivity } from "../activity/record-activity.js";
import { assertLevel } from "../auth/assert-level.js";
import { NotFoundError, ValidationError } from "../errors.js";
import { fetchItemJob } from "../ingestion/fetch-item-job.js";
import { quote } from "../operations/quote.js";
import { withOperation } from "../operations/with-operation.js";
import { decodeRelevanceCursor, encodeRelevanceCursor } from "../search/relevance-cursor.js";
import { resolveFilters } from "../search/resolve-filters.js";
import { acceptTags } from "../tags/accept-tags.js";
import { normalizeTagNames } from "../tags/normalize-tag-names.js";
import { resolveTagIds, resolveTagNames } from "../tags/resolve-tags.js";
import { restoreItems } from "../trash/trash-actions.js";
import { defaultTitle } from "./default-title.js";
import { decodeCursor, encodeCursor } from "./item-cursor.js";
import { groupOf, toGroupCount } from "./item-groups.js";
import { itemUpdateLabel } from "./item-labels.js";
import type { ItemListFilter } from "./models/item-list-filter.js";
import type { ItemPage } from "./models/item-page.js";
import type { ItemRevision } from "./models/item-revision.js";
import type { ItemService } from "./models/item-service.js";
import type { ItemServiceDeps } from "./models/item-service-deps.js";
import type { SavedItem } from "./models/saved-item.js";
import { normalizeUrl } from "./normalize-url.js";
import { requireLiveItem, requireProjectId, reviseItem } from "./revise-item.js";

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
      const urlNormalized = normalizeUrl(input.url);

      return withOperation(deps, actor, `Saved ${quote(input.url.trim())}`, (op): SavedItem => {
        const { repos } = op;
        const existing = repos.items.findByNormalizedUrl(urlNormalized);
        if (existing) return { item: existing, created: false };

        const trashed = repos.trash.findItemByNormalizedUrl(urlNormalized);
        if (trashed) {
          if (input.projectId) requireProjectId(repos, input.projectId);
          restoreItems(op, deps.enqueue, [trashed], "resaved");
          const { item } = reviseItem(op, requireLiveItem(repos, trashed.id), {
            ...(input.projectId && { project: { kind: "set", id: input.projectId } }),
            addTags: input.tags ?? [],
          });
          op.setLabel(`Restored ${quote(item.title)} from trash`);
          return { item, created: false, restoredFromTrash: true };
        }

        if (input.projectId) requireProjectId(repos, input.projectId);
        const {
          names: tagNames,
          existing: existingTags,
          missing: createdTags,
        } = resolveTagNames(repos, input.tags ?? []);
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
        acceptTags(op, existingTags, "assigned");
        repos.items.setTags(row.id, resolveTagIds(op, tagNames), now);
        deps.enqueue(fetchItemJob(row.id), repos.jobs);

        const data: ActivityData = { url: row.url };
        if (row.projectId) data.projectId = row.projectId;
        if (tagNames.length > 0) data.tags = tagNames;
        if (createdTags.length > 0) data.createdTags = createdTags;
        recordActivity(op, {
          action: "item.created",
          targetType: "item",
          targetId: row.id,
          data,
        });

        return { item: requireLiveItem(repos, row.id), created: true };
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
  };
}
