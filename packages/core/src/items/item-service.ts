import type { ItemCountQuery, ItemFilter, ItemGroupBy, ItemListSort, SearchText } from "@hako/db";
import { tagNameKey } from "@hako/db";
import { hasText, parseQuery, type QueryFilter } from "@hako/query";
import { maxPastedTextLength } from "@hako/schemas";
import { recordActivity } from "../activity/record-activity.js";
import { assertLevel } from "../auth/assert-level.js";
import { notFound, ValidationError } from "../errors.js";
import { ocrFileJobType } from "../files/file-jobs.js";
import { contentJobFor, contentJobTypeOf } from "../ingestion/content-job.js";
import { countLabel, quote } from "../operations/quote.js";
import { withOperation } from "../operations/with-operation.js";
import { relatedItemIds } from "../search/related-item-ids.js";
import { decodeRelevanceCursor, encodeRelevanceCursor } from "../search/relevance-cursor.js";
import { resolveFilters } from "../search/resolve-filters.js";
import { normalizeTagNames } from "../tags/normalize-tag-names.js";
import type { ItemContentSetData } from "../undo/models/item-content-set-data.js";
import { decodeCursor, encodeCursor } from "./item-cursor.js";
import { groupOf, toGroupCount } from "./item-groups.js";
import { itemUpdateLabel, organizeLabel } from "./item-labels.js";
import { countWords, dropItemText, storeItemText, typeForWords } from "./item-text.js";
import type { ItemListFilter } from "./models/item-list-filter.js";
import type { ItemPage } from "./models/item-page.js";
import type { ItemRevision } from "./models/item-revision.js";
import type { ItemService } from "./models/item-service.js";
import type { ItemServiceDeps } from "./models/item-service-deps.js";
import type { ItemWithContent } from "./models/item-with-content.js";
import { readText } from "./read-text.js";
import { requireLiveItem, reviseItem } from "./revise-item.js";
import { saveUrl } from "./save-url.js";
import { textPartsOf } from "./text-parts.js";

const defaultPageSize = 50;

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

  function findInOrder(ids: string[]) {
    const byId = new Map(store.items.findByIds(ids).map((item) => [item.id, item]));
    return ids.flatMap((id) => byId.get(id) ?? []);
  }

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
    const page: ItemPage = { items: findInOrder(pageIds) };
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

    statusCounts() {
      const counts = { all: 0, inbox: 0, read: 0, archived: 0 };
      for (const { key, count } of store.items.countGroups({ filters: [] }, "status")) {
        if (key === "inbox" || key === "read" || key === "archived") counts[key] = count;
        counts.all += count;
      }
      return counts;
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
      if (!item) throw notFound("item", id);
      return item;
    },

    related(id, limit) {
      const item = store.items.findById(id);
      if (!item) throw notFound("item", id);
      return findInOrder(relatedItemIds(store, item, limit));
    },

    getWithContent(id) {
      const item = store.items.findById(id);
      if (!item) throw notFound("item", id);
      const found: ItemWithContent = { item };
      const content = store.itemContent.find(id);
      if (content) found.content = content;
      const transcript = store.itemTranscripts.find(id);
      if (transcript) found.transcript = transcript;
      const fetchJob = store.jobs.latestForTarget(contentJobTypeOf(item.type), "item", id);
      if (fetchJob) found.fetchJob = fetchJob;
      return found;
    },

    read(id, range) {
      const item = store.items.findById(id);
      if (!item) throw notFound("item", id);
      const unit = item.file?.kind === "pdf" ? "page" : "section";
      const ocr = item.file && store.jobs.latestForTarget(ocrFileJobType, "item", id)?.status;
      return {
        item,
        unit,
        pending: item.fetchStatus === "pending" || ocr === "queued" || ocr === "running",
        reading: readText(textPartsOf(store, item), unit, range),
      };
    },

    update(actor, id, changes) {
      assertLevel(actor, "reorganize");

      return withOperation(deps, actor, "Edited item", (op) => {
        const current = requireLiveItem(op.repos, id);
        const revision: ItemRevision = {};
        if (changes.title !== undefined) revision.title = changes.title;
        if (changes.description !== undefined) revision.description = changes.description;
        if (changes.url !== undefined) revision.url = changes.url;
        if (changes.status !== undefined) revision.status = changes.status;
        if (changes.project) revision.project = changes.project;
        if (changes.tags) {
          const keys = new Set(normalizeTagNames(changes.tags).map(tagNameKey));
          revision.addTags = changes.tags;
          revision.removeTags = current.tags.filter((t) => !keys.has(tagNameKey(t)));
        }
        const { item, data } = reviseItem(op, current, revision, deps.enqueue);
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
        deps.enqueue(contentJobFor(item), repos.jobs);
        recordActivity(op, {
          action: "item.refetch_requested",
          targetKind: "item",
          targetId: id,
          data: { ...(item.url && { url: item.url }) },
        });
        return requireLiveItem(repos, id);
      });
    },

    setContent(actor, id, markdown) {
      assertLevel(actor, "reorganize");
      const text = markdown.trim();
      if (!text || text.length > maxPastedTextLength) {
        throw new ValidationError(
          "invalid_content",
          "The text must be between 1 and 1,000,000 characters",
          {
            length: text.length,
          },
        );
      }
      return withOperation(deps, actor, "Pasted the text", (op) => {
        const { repos } = op;
        const current = requireLiveItem(repos, id);
        const previous = repos.itemContent.find(id);
        const now = deps.now();
        const wordCount = countWords(text);
        const type = typeForWords(wordCount, current.type);
        storeItemText(repos, id, { contentMd: text, wordCount, extractedAt: now });
        repos.items.setFetchState(id, {
          type,
          fetchStatus: "ok",
          fetchedVia: "user",
          updatedAt: now,
        });
        if (!current.editedFields.includes("content")) {
          repos.items.setEditedFields(id, [...current.editedFields, "content"]);
        }
        const data: ItemContentSetData = {
          type: { from: current.type, to: type },
          fetchStatus: current.fetchStatus,
          wasEdited: current.editedFields.includes("content"),
          extractedAt: now.getTime(),
        };
        if (previous) {
          data.previous = {
            contentMd: previous.contentMd,
            wordCount: previous.wordCount,
            extractedAt: previous.extractedAt.getTime(),
          };
        }
        if (current.fetchError) data.fetchError = current.fetchError;
        if (current.fetchedVia) data.fetchedVia = current.fetchedVia;
        recordActivity(op, { action: "item.content_set", targetKind: "item", targetId: id, data });
        op.setLabel(`Pasted the text of ${quote(current.title)}`);
        return requireLiveItem(repos, id);
      });
    },

    resetFields(actor, id, fields) {
      assertLevel(actor, "reorganize");
      return withOperation(deps, actor, "Used the fetched values", (op) => {
        const { repos } = op;
        const current = requireLiveItem(repos, id);
        const resetting = current.editedFields.filter((f) => fields.includes(f));
        if (resetting.length === 0) return current;
        const kept = current.editedFields.filter((f) => !resetting.includes(f));
        repos.items.setEditedFields(
          id,
          kept,
          resetting.includes("title") ? "extracted" : undefined,
        );
        // The fetch stores the page's image again; the user's one stays until the sweep.
        if (resetting.includes("image")) repos.items.setImage(id, undefined, deps.now());
        if (resetting.includes("content")) {
          dropItemText(repos, id);
          repos.items.setFetchState(id, {
            type: "link",
            fetchStatus: "pending",
            updatedAt: deps.now(),
          });
        } else {
          repos.items.setFetchStatus(id, "pending");
        }
        deps.enqueue(contentJobFor(current), repos.jobs);
        recordActivity(op, {
          action: "item.fields_reset",
          targetKind: "item",
          targetId: id,
          data: { fields: resetting },
        });
        op.setLabel(`Fetching the original ${resetting.join(" and ")} of ${quote(current.title)}`);
        return requireLiveItem(repos, id);
      });
    },

    refetchMany(actor, ids) {
      assertLevel(actor, "reorganize");
      return withOperation(deps, actor, "Fetched items again", (op) => {
        const { repos } = op;
        const refetched: string[] = [];
        const ignored: string[] = [];
        const unique = [...new Set(ids)];
        const found = new Map(repos.items.findByIds(unique).map((item) => [item.id, item]));
        for (const id of unique) {
          const item = found.get(id);
          if (!item) {
            ignored.push(id);
            continue;
          }
          repos.items.setFetchStatus(id, "pending");
          deps.enqueue(contentJobFor(item), repos.jobs);
          recordActivity(op, {
            action: "item.refetch_requested",
            targetKind: "item",
            targetId: id,
            data: { ...(item.url && { url: item.url }) },
          });
          refetched.push(id);
        }
        op.setLabel(`Fetching ${countLabel(refetched.length, "item")} again`);
        return { refetched, ignored };
      });
    },

    organizeMany(actor, ids, changes) {
      assertLevel(actor, "reorganize");
      return withOperation(deps, actor, "Organized items", (op) => {
        const { repos } = op;
        const project =
          changes.project?.kind === "set" ? repos.projects.findById(changes.project.id) : undefined;
        if (changes.project?.kind === "set" && !project)
          throw notFound("project", changes.project.id);
        const revision: ItemRevision = {};
        if (changes.project) revision.project = changes.project;
        if (changes.addTags) revision.addTags = changes.addTags;
        const updated: string[] = [];
        const ignored: string[] = [];
        const unique = [...new Set(ids)];
        const found = new Map(repos.items.findByIds(unique).map((item) => [item.id, item]));
        for (const id of unique) {
          const item = found.get(id);
          if (!item) {
            ignored.push(id);
            continue;
          }
          const { data } = reviseItem(op, item, revision, deps.enqueue);
          if (Object.keys(data).length > 0) updated.push(id);
        }
        op.setLabel(organizeLabel(updated.length, changes, project?.name));
        return { updated, ignored };
      });
    },
  };
}
