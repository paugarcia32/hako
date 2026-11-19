import type { ActivityData, ProjectRecord, Repositories } from "@hako/db";
import { ProjectColor, pickProjectColor } from "@hako/schemas";
import { fieldChange } from "../activity/field-change.js";
import { recordActivity } from "../activity/record-activity.js";
import { assertCanDelete } from "../auth/assert-can-delete.js";
import { assertLevel } from "../auth/assert-level.js";
import { ConflictError, NotFoundError, ValidationError } from "../errors.js";
import { countLabel } from "../operations/quote.js";
import { withOperation } from "../operations/with-operation.js";
import { rewriteSmartViews } from "../smart-views/rewrite-smart-views.js";
import { createDeletion } from "../trash/trash-actions.js";
import type { ProjectService } from "./models/project-service.js";
import type { ProjectServiceDeps } from "./models/project-service-deps.js";
import { moveProjectToTrash } from "./project-trash.js";

const editableFields = ["name", "description", "color", "icon"] as const;

function requireProject(repos: Repositories, id: string): ProjectRecord {
  const project = repos.projects.findById(id);
  if (!project) throw new NotFoundError("project_not_found", "Project not found", { id });
  return project;
}

function assertNameFree(repos: Repositories, name: string, exceptId?: string): void {
  const taken = repos.projects.findByName(name);
  if (taken && taken.id !== exceptId) {
    throw new ConflictError("project_exists", `A project named "${taken.name}" already exists`, {
      id: taken.id,
    });
  }
}

function withCount(repos: Repositories, project: ProjectRecord) {
  return { ...project, itemCount: repos.projects.countItems(project.id) };
}

function cleanDescription(description: string | undefined): string | undefined {
  const trimmed = description?.trim();
  return trimmed ? trimmed : undefined;
}

export function defaultProjectColor(repos: Repositories): ProjectColor {
  return pickProjectColor(
    repos.projects.list().map((p) => ProjectColor.catch("neutral").parse(p.color)),
  );
}

export function createProjectService(deps: ProjectServiceDeps): ProjectService {
  const { store } = deps;

  return {
    list() {
      return store.projects.listWithCounts();
    },

    get(id) {
      return store.transaction((repos) => {
        const project = requireProject(repos, id);
        return {
          ...withCount(repos, project),
          counts: repos.projects.countItemsByStatus(id),
        };
      });
    },

    create(actor, input) {
      assertLevel(actor, "reorganize");

      return withOperation(deps, actor, `Created project ${input.name.trim()}`, (op) => {
        const { repos } = op;
        const name = input.name.trim();
        assertNameFree(repos, name);
        const now = deps.now();
        const project: ProjectRecord = {
          id: deps.newId(),
          name,
          color: input.color ?? defaultProjectColor(repos),
          icon: input.icon ?? "dot",
          position: repos.projects.nextPosition(),
          createdAt: now,
          updatedAt: now,
        };
        const description = cleanDescription(input.description);
        if (description) project.description = description;

        repos.projects.insert(project);
        const data: ActivityData = { name, color: project.color, icon: project.icon };
        if (description) data.description = description;
        recordActivity(op, {
          action: "project.created",
          targetType: "project",
          targetId: project.id,
          data,
        });
        return { ...project, itemCount: 0 };
      });
    },

    update(actor, id, input) {
      assertLevel(actor, "reorganize");

      return withOperation(deps, actor, "Edited project", (op) => {
        const { repos } = op;
        const current = requireProject(repos, id);
        const next: ProjectRecord = { ...current };
        if (input.name !== undefined) next.name = input.name.trim();
        if (next.name !== current.name) assertNameFree(repos, next.name, id);
        if (input.description !== undefined) next.description = cleanDescription(input.description);
        if (input.color !== undefined) next.color = input.color;
        if (input.icon !== undefined) next.icon = input.icon;

        const data: ActivityData = {};
        for (const field of editableFields) {
          if (next[field] !== current[field])
            data[field] = fieldChange(current[field], next[field]);
        }
        if (Object.keys(data).length === 0) return withCount(repos, current);

        next.updatedAt = deps.now();
        repos.projects.save(next);
        if (data.name) {
          rewriteSmartViews(op, {
            key: "project",
            from: [current.name],
            to: next.name,
            reason: "project.renamed",
          });
        }
        op.setLabel(
          data.name
            ? `Renamed project ${current.name} to ${next.name}`
            : `Edited project ${current.name}`,
        );
        recordActivity(op, {
          action: data.name ? "project.renamed" : "project.updated",
          targetType: "project",
          targetId: id,
          data,
        });
        return withCount(repos, next);
      });
    },

    reorder(actor, ids) {
      assertLevel(actor, "reorganize");
      return withOperation(deps, actor, "Reordered projects", (op) => {
        const { repos } = op;
        const current = repos.projects.list().map((p) => p.id);
        const sameSet =
          ids.length === current.length &&
          new Set(ids).size === ids.length &&
          current.every((id) => ids.includes(id));
        if (!sameSet) {
          throw new ValidationError(
            "project_invalid_order",
            "The order must list every project exactly once",
            { expected: current.length, received: ids.length },
          );
        }
        if (ids.join(",") !== current.join(",")) {
          repos.projects.setPositions(ids, deps.now());
          recordActivity(op, {
            action: "project.reordered",
            targetType: "project",
            targetId: "order",
            data: { ids: fieldChange(current, ids) },
          });
        }
        return repos.projects.listWithCounts();
      });
    },

    delete(actor, id, mode) {
      assertCanDelete(actor);
      return withOperation(deps, actor, "Deleted project", (op) => {
        const project = requireProject(op.repos, id);
        const deletionId = createDeletion(op, project.id);
        const count = moveProjectToTrash(op, project, mode, deletionId);
        if (mode === "keep") {
          op.setLabel(
            count > 0
              ? `Moved project ${project.name} to trash · ${countLabel(count, "item")} kept without a project`
              : `Moved project ${project.name} to trash`,
          );
          return { deletionId, itemsUnassigned: count };
        }
        op.setLabel(`Moved project ${project.name} and ${countLabel(count, "item")} to trash`);
        return { deletionId, itemsTrashed: count };
      });
    },
  };
}
