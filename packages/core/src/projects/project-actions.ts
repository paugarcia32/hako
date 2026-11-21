import type { ActivityData, ProjectRecord, Repositories } from "@hako/db";
import { type CreateProjectInput, ProjectColor, pickProjectColor } from "@hako/schemas";
import { recordActivity } from "../activity/record-activity.js";
import { ConflictError } from "../errors.js";
import type { OperationScope } from "../operations/models/operation-scope.js";

export function assertNameFree(repos: Repositories, name: string, exceptId?: string): void {
  const taken = repos.projects.findByName(name);
  if (taken && taken.id !== exceptId) {
    throw new ConflictError("project_exists", `A project named "${taken.name}" already exists`, {
      id: taken.id,
    });
  }
}

export function cleanDescription(description: string | undefined): string | undefined {
  const trimmed = description?.trim();
  return trimmed ? trimmed : undefined;
}

export function defaultProjectColor(repos: Repositories): ProjectColor {
  return pickProjectColor(
    repos.projects.list().map((p) => ProjectColor.catch("neutral").parse(p.color)),
  );
}

export function addProject(op: OperationScope, input: CreateProjectInput): ProjectRecord {
  const { repos, runtime } = op;
  const name = input.name.trim();
  assertNameFree(repos, name);
  const now = runtime.now();
  const project: ProjectRecord = {
    id: runtime.newId(),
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
  return project;
}
