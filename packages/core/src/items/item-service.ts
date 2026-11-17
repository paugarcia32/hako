import type { ActivityData, ItemRecord, ItemRow, Repositories } from "@hako/db";
import { actorRef } from "../activity/actor-ref.js";
import { fieldChange } from "../activity/field-change.js";
import { recordActivity } from "../activity/record-activity.js";
import { assertLevel } from "../auth/assert-level.js";
import { NotFoundError } from "../errors.js";
import { fetchItemJob } from "../ingestion/fetch-item-job.js";
import { normalizeTagName, normalizeTagNames } from "../tags/normalize-tag-names.js";
import { resolveTagIds } from "../tags/resolve-tags.js";
import { defaultTitle } from "./default-title.js";
import { decodeCursor, encodeCursor } from "./item-cursor.js";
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

export function createItemService(deps: ItemServiceDeps): ItemService {
  const { store } = deps;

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
      const rows = store.items.list({
        ...(filter.status && { status: filter.status }),
        ...(filter.project && { project: filter.project }),
        ...(filter.tag !== undefined && { tag: normalizeTagName(filter.tag) }),
        ...(filter.cursor && { after: decodeCursor(filter.cursor) }),
        limit: limit + 1,
      });
      const items = rows.slice(0, limit);
      const last = items.at(-1);
      return rows.length > limit && last ? { items, nextCursor: encodeCursor(last) } : { items };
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
