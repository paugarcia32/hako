import type { ActivityData, Repositories, TagRecord } from "@hako/db";
import { fieldChange } from "../activity/field-change.js";
import { recordActivity } from "../activity/record-activity.js";
import { assertLevel } from "../auth/assert-level.js";
import { ConflictError, NotFoundError } from "../errors.js";
import { withOperation } from "../operations/with-operation.js";
import { rewriteSmartViews } from "../smart-views/rewrite-smart-views.js";
import type { TagService } from "./models/tag-service.js";
import type { TagServiceDeps } from "./models/tag-service-deps.js";
import { normalizeTagName } from "./normalize-tag-names.js";

function requireTag(repos: Repositories, id: string): TagRecord {
  const tag = repos.tags.findById(id);
  if (!tag) throw new NotFoundError("tag_not_found", "Tag not found", { id });
  return tag;
}

function withCount(repos: Repositories, tag: TagRecord) {
  return { ...tag, itemCount: repos.tags.countItems(tag.id) };
}

export function createTagService(deps: TagServiceDeps): TagService {
  const { store } = deps;

  return {
    list() {
      return store.tags.listWithCounts();
    },

    update(actor, id, input) {
      assertLevel(actor, "reorganize");

      return withOperation(deps, actor, "Edited tag", (op) => {
        const { repos } = op;
        const current = requireTag(repos, id);
        const next: TagRecord = { ...current };
        const data: ActivityData = {};

        const name = input.name === undefined ? undefined : normalizeTagName(input.name);
        if (name !== undefined && name !== current.name) {
          const [taken] = repos.tags.findByNames([name]);
          if (taken) {
            throw new ConflictError("tag_exists", `A tag named "${name}" already exists`, {
              id: taken.id,
            });
          }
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

        if (Object.keys(data).length === 0) return withCount(repos, current);

        repos.tags.save(next);
        if (data.name) {
          // TODO(tag-merge): merging tags must call rewriteSmartViews with reason "tag.merged".
          rewriteSmartViews(op, {
            key: "tag",
            from: current.name,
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
        return withCount(repos, next);
      });
    },

    delete(actor, id) {
      assertLevel(actor, "reorganize");

      withOperation(deps, actor, "Deleted tag", (op) => {
        const { repos } = op;
        const tag = requireTag(repos, id);
        op.setLabel(`Deleted tag ${tag.name}`);
        const itemIds = repos.tags.listItemIds(id);
        repos.tags.delete(id);
        const data: ActivityData = {
          name: tag.name,
          createdAt: tag.createdAt.toISOString(),
          itemIds,
        };
        if (tag.description) data.description = tag.description;
        recordActivity(op, { action: "tag.deleted", targetType: "tag", targetId: id, data });
      });
    },
  };
}
