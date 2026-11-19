import type { ActivityData, ProjectRecord, Repositories } from "@hako/db";
import { fieldChange } from "../activity/field-change.js";
import { recordActivity } from "../activity/record-activity.js";
import { assertLevel } from "../auth/assert-level.js";
import { ConflictError, NotFoundError } from "../errors.js";
import { withOperation } from "../operations/with-operation.js";
import { rewriteSmartViews } from "../smart-views/rewrite-smart-views.js";
import type { ProjectService } from "./models/project-service.js";
import type { ProjectServiceDeps } from "./models/project-service-deps.js";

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

export function createProjectService(deps: ProjectServiceDeps): ProjectService {
  const { store } = deps;

  return {
    list() {
      return store.projects.listWithCounts();
    },

    create(actor, input) {
      assertLevel(actor, "reorganize");

      return withOperation(deps, actor, `Created project ${input.name.trim()}`, (op) => {
        const { repos } = op;
        const name = input.name.trim();
        assertNameFree(repos, name);
        const now = deps.now();
        const project: ProjectRecord = { id: deps.newId(), name, createdAt: now, updatedAt: now };
        const description = cleanDescription(input.description);
        if (description) project.description = description;

        repos.projects.insert(project);
        recordActivity(op, {
          action: "project.created",
          targetType: "project",
          targetId: project.id,
          data: { name },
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
        const data: ActivityData = {};

        const name = input.name?.trim();
        if (name !== undefined && name !== current.name) {
          assertNameFree(repos, name, id);
          next.name = name;
          data.name = fieldChange(current.name, name);
        }

        if (input.description !== undefined) {
          const description = cleanDescription(input.description);
          if (description !== current.description) {
            next.description = description;
            data.description = fieldChange(current.description, description);
          }
        }

        if (Object.keys(data).length === 0) return withCount(repos, current);

        next.updatedAt = deps.now();
        repos.projects.save(next);
        if (data.name) {
          rewriteSmartViews(op, {
            key: "project",
            from: current.name,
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

    delete(actor, id) {
      assertLevel(actor, "reorganize");

      withOperation(deps, actor, "Deleted project", (op) => {
        const { repos } = op;
        const project = requireProject(repos, id);
        op.setLabel(`Deleted project ${project.name}`);
        const itemIds = repos.items.listIdsInProject(id);
        repos.projects.delete(id);
        const data: ActivityData = {
          name: project.name,
          createdAt: project.createdAt.toISOString(),
          itemIds,
        };
        if (project.description) data.description = project.description;
        recordActivity(op, {
          action: "project.deleted",
          targetType: "project",
          targetId: id,
          data,
        });
      });
    },
  };
}
