import type { ActivityData, Repositories, TagRecord } from "@hako/db";
import { actorRef } from "../activity/actor-ref.js";
import { fieldChange } from "../activity/field-change.js";
import { recordActivity } from "../activity/record-activity.js";
import { assertCanDelete } from "../auth/assert-can-delete.js";
import { assertLevel } from "../auth/assert-level.js";
import { assertUser } from "../auth/assert-user.js";
import { ConflictError, NotFoundError, ValidationError } from "../errors.js";
import type { OperationScope } from "../operations/models/operation-scope.js";
import { withOperation } from "../operations/with-operation.js";
import { planSmartViewRewrites, rewriteSmartViews } from "../smart-views/rewrite-smart-views.js";
import { acceptTags } from "./accept-tags.js";
import { tagAliases } from "./aliases.js";
import { findDuplicates } from "./find-duplicates.js";
import { findSimilar } from "./find-similar.js";
import type { MergePlan } from "./models/merge-plan.js";
import type { TagDetails } from "./models/tag-details.js";
import type { TagService } from "./models/tag-service.js";
import type { TagServiceDeps } from "./models/tag-service-deps.js";
import { requireTagName } from "./normalize-tag-names.js";
import { filterAndSortTags } from "./sort-tags.js";
import { newTagStatus } from "./tag-creator.js";
import { withCreators } from "./tag-creators.js";
import { tagSnapshot } from "./tag-snapshot.js";

function tagNotFound(id: string) {
  return new NotFoundError("tag_not_found", "Tag not found", { id });
}

function requireTag(repos: Repositories, id: string): TagRecord {
  const tag = repos.tags.findById(id);
  if (!tag) throw tagNotFound(id);
  return tag;
}

function requireTags(repos: Repositories, ids: string[]): TagRecord[] {
  const unique = [...new Set(ids)];
  const byId = new Map(repos.tags.findByIds(unique).map((t) => [t.id, t]));
  return unique.map((id) => {
    const tag = byId.get(id);
    if (!tag) throw tagNotFound(id);
    return tag;
  });
}

function tagExists(existing: TagRecord): ConflictError {
  return new ConflictError("tag_exists", `A tag named "${existing.name}" already exists`, {
    existingTag: { id: existing.id, name: existing.name },
  });
}

function details(repos: Repositories, id: string): TagDetails {
  const tag = repos.tags.findWithStats(id);
  if (!tag) throw tagNotFound(id);
  const [withCreator] = withCreators(repos, [tag]);
  if (!withCreator) throw tagNotFound(id);
  return withCreator;
}

function planMerge(repos: Repositories, sourceIds: string[], targetId: string): MergePlan {
  if (sourceIds.includes(targetId)) {
    throw new ValidationError("merge_target_is_source", "A tag can't be merged into itself", {
      id: targetId,
    });
  }
  return { sources: requireTags(repos, sourceIds), target: requireTag(repos, targetId) };
}

function countLabel(tags: TagRecord[], one: string, many: string): string {
  const [first] = tags;
  return tags.length === 1 && first ? `${one} ${first.name}` : `${many} ${tags.length} tags`;
}

function removeTags(
  op: OperationScope,
  tags: TagRecord[],
  action: "tag.deleted" | "tag.rejected",
): void {
  for (const tag of tags) {
    const data: ActivityData = tagSnapshot(op.repos, tag);
    op.repos.tags.delete(tag.id);
    recordActivity(op, { action, targetType: "tag", targetId: tag.id, data });
  }
}

export function createTagService(deps: TagServiceDeps): TagService {
  const { store } = deps;

  function allDetails(): TagDetails[] {
    return withCreators(store, store.tags.listWithStats());
  }

  return {
    list(query = { filter: "all", sort: "most_used" }) {
      return filterAndSortTags(allDetails(), query.filter, query.sort);
    },

    duplicates() {
      const candidates = allDetails().filter((t) => t.itemCount > 0 || t.status === "suggested");
      return findDuplicates(candidates, store.tags.listDismissals(), tagAliases);
    },

    similar(name) {
      return findSimilar(requireTagName(name), allDetails(), tagAliases);
    },

    create(actor, input) {
      assertLevel(actor, "reorganize");
      const name = requireTagName(input.name);

      return withOperation(deps, actor, `Created tag ${name}`, (op) => {
        const { repos } = op;
        const [existing] = repos.tags.findByNames([name]);
        if (existing) throw tagExists(existing);
        const now = deps.now();
        const tag: TagRecord = {
          id: deps.newId(),
          name,
          createdBy: actorRef(actor),
          status: newTagStatus(actor),
          createdAt: now,
          updatedAt: now,
        };
        const description = input.description?.trim();
        if (description) tag.description = description;
        repos.tags.insert(tag);
        recordActivity(op, {
          action: "tag.created",
          targetType: "tag",
          targetId: tag.id,
          data: { name, status: tag.status },
        });
        return details(repos, tag.id);
      });
    },

    update(actor, id, input) {
      assertLevel(actor, "reorganize");

      return withOperation(deps, actor, "Edited tag", (op) => {
        const { repos } = op;
        const current = requireTag(repos, id);
        const next: TagRecord = { ...current };
        const data: ActivityData = {};

        const name = input.name === undefined ? undefined : requireTagName(input.name);
        if (name !== undefined && name !== current.name) {
          const taken = repos.tags.findByNames([name]).find((t) => t.id !== id);
          if (taken) throw tagExists(taken);
          next.name = name;
          data.name = fieldChange(current.name, name);
        }

        if (input.description !== undefined) {
          const description = input.description.trim() || undefined;
          if (description !== current.description) {
            next.description = description;
            data.description = fieldChange(current.description, description);
          }
        }

        if (Object.keys(data).length === 0) return details(repos, id);

        acceptTags(op, [current], data.name ? "renamed" : "described");
        next.status = repos.tags.findById(id)?.status ?? next.status;
        next.updatedAt = deps.now();
        repos.tags.save(next);
        if (data.name) {
          rewriteSmartViews(op, {
            key: "tag",
            from: [current.name],
            to: next.name,
            reason: "tag.renamed",
          });
        }
        op.setLabel(
          data.name ? `Renamed tag ${current.name} to ${next.name}` : `Edited tag ${current.name}`,
        );
        recordActivity(op, {
          action: data.name ? "tag.renamed" : "tag.updated",
          targetType: "tag",
          targetId: id,
          data,
        });
        return details(repos, id);
      });
    },

    previewMerge({ sourceIds, targetId }) {
      const { sources, target } = planMerge(store, sourceIds, targetId);
      const targetItems = new Set(store.tags.liveItemIds([target.id]));
      const sourceItems = store.tags.liveItemIds(sources.map((s) => s.id));
      const already = sourceItems.filter((itemId) => targetItems.has(itemId)).length;
      return {
        itemsGaining: sourceItems.length - already,
        itemsAlreadyHaving: already,
        smartViewsUpdated: planSmartViewRewrites(store.smartViews.list(), {
          key: "tag",
          from: sources.map((s) => s.name),
          to: target.name,
          reason: "tag.merged",
        }).map(({ view }) => ({ id: view.id, name: view.name })),
      };
    },

    merge(actor, { sourceIds, targetId }) {
      assertLevel(actor, "reorganize");

      return withOperation(deps, actor, "Merged tags", (op) => {
        const { repos } = op;
        const { sources, target } = planMerge(repos, sourceIds, targetId);
        op.setLabel(`${countLabel(sources, "Merged", "Merged")} into ${target.name}`);
        const now = deps.now();

        const targetItems = new Set(repos.tags.listItemIds(target.id));
        const gained = new Set<string>();
        for (const source of sources) {
          for (const itemId of repos.tags.listItemIds(source.id)) {
            if (!targetItems.has(itemId)) gained.add(itemId);
          }
        }
        const gainedItemIds = [...gained].sort();
        repos.tags.addLinks(target.id, gainedItemIds, now);

        const snapshots = sources.map((source) => tagSnapshot(repos, source));
        const data: ActivityData = { sources: snapshots, gainedItemIds };
        const description = target.description
          ? undefined
          : sources.find((s) => s.description)?.description;

        rewriteSmartViews(op, {
          key: "tag",
          from: sources.map((s) => s.name),
          to: target.name,
          reason: "tag.merged",
        });
        for (const source of sources) repos.tags.delete(source.id);
        if (description) {
          repos.tags.save({ ...target, description, updatedAt: now });
          data.description = fieldChange(undefined, description);
        }
        acceptTags(op, [target], "merge_target");
        recordActivity(op, { action: "tag.merged", targetType: "tag", targetId: target.id, data });
        return details(repos, target.id);
      });
    },

    delete(actor, ids) {
      assertCanDelete(actor);

      withOperation(deps, actor, "Deleted tags", (op) => {
        const tags = requireTags(op.repos, ids);
        op.setLabel(countLabel(tags, "Deleted tag", "Deleted"));
        removeTags(op, tags, "tag.deleted");
      });
    },

    accept(actor, ids) {
      assertUser(actor);

      return withOperation(deps, actor, "Accepted tags", (op) => {
        const tags = requireTags(op.repos, ids);
        op.setLabel(countLabel(tags, "Accepted tag", "Accepted"));
        acceptTags(op, tags, "explicit");
        return tags.map((t) => details(op.repos, t.id));
      });
    },

    reject(actor, ids) {
      assertUser(actor);

      withOperation(deps, actor, "Rejected tags", (op) => {
        const tags = requireTags(op.repos, ids);
        const confirmed = tags.filter((t) => t.status === "confirmed");
        if (confirmed.length > 0) {
          throw new ValidationError("tag_not_suggested", "Only suggested tags can be rejected", {
            ids: confirmed.map((t) => t.id),
          });
        }
        op.setLabel(countLabel(tags, "Rejected tag", "Rejected"));
        removeTags(op, tags, "tag.rejected");
      });
    },

    dismissDuplicate(actor, [a, b]) {
      assertUser(actor);
      if (a === b) {
        throw new ValidationError("same_tag", "A tag can't be a duplicate of itself", { id: a });
      }

      withOperation(deps, actor, "Marked tags as not duplicates", (op) => {
        const tags = requireTags(op.repos, [a, b]);
        const [tagAId, tagBId] = a < b ? [a, b] : [b, a];
        const dismissed = op.repos.tags
          .listDismissals()
          .some((d) => d.tagAId === tagAId && d.tagBId === tagBId);
        if (dismissed) return;
        op.setLabel(`Marked ${tags.map((t) => t.name).join(" and ")} as not duplicates`);
        op.repos.tags.insertDismissal({ tagAId, tagBId }, deps.now());
        recordActivity(op, {
          action: "tag.duplicate_dismissed",
          targetType: "tag",
          targetId: tagAId,
          data: { tagIds: [tagAId, tagBId] },
        });
      });
    },
  };
}
