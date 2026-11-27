import type { ActivityData, ProjectRecord } from "@hako/db";
import { fieldChange } from "../activity/field-change.js";
import { recordActivity } from "../activity/record-activity.js";
import { ProjectDeletedData } from "../projects/models/project-deleted-data.js";
import { ProjectRestoredData } from "../projects/models/project-restored-data.js";
import { moveProjectToTrash, restoreProjectDeletion } from "../projects/project-trash.js";
import { createDeletion } from "../trash/trash-actions.js";
import type { Inverse } from "./models/inverse.js";
import { ProjectChangesData } from "./models/project-changes-data.js";
import { ReorderData } from "./models/reorder-data.js";
import { parseData, undoConflict } from "./undo-conflict.js";

export const undoProjectCreated: Inverse = ({ op, row }) => {
  const project = op.repos.projects.findById(row.targetId);
  if (!project) throw undoConflict(row, "the project was deleted since");
  moveProjectToTrash(op, project, "keep", createDeletion(op, project.id));
};

export const undoProjectChanged: Inverse = ({ op, row }) => {
  const changes = parseData(row, ProjectChangesData);
  const { repos } = op;
  const current = repos.projects.findById(row.targetId);
  if (!current) throw undoConflict(row, "the project was deleted since");
  const next: ProjectRecord = { ...current, updatedAt: op.runtime.now() };
  const data: ActivityData = {};
  for (const field of ["name", "description", "color", "icon"] as const) {
    const change = changes[field];
    if (!change) continue;
    if (current[field] !== change.to) {
      throw undoConflict(row, `${current.name} changed since`, current.name);
    }
    data[field] = fieldChange(current[field], change.from);
  }
  if (changes.name?.from !== undefined) next.name = changes.name.from;
  if (changes.description) next.description = changes.description.from;
  if (changes.color?.from !== undefined) next.color = changes.color.from;
  if (changes.icon?.from !== undefined) next.icon = changes.icon.from;
  const taken = repos.projects.findByName(next.name);
  if (taken && taken.id !== current.id) {
    throw undoConflict(row, `the name ${next.name} is used by another project`, next.name);
  }
  repos.projects.save(next);
  recordActivity(op, {
    action: data.name ? "project.renamed" : "project.updated",
    targetKind: "project",
    targetId: current.id,
    data,
  });
};

export const undoProjectDeleted: Inverse = ({ op, row, enqueue }) => {
  const { deletionId } = parseData(row, ProjectDeletedData);
  const project = op.repos.trash.findProject(row.targetId);
  if (!project || project.deletionId !== deletionId) {
    throw undoConflict(row, "the project is no longer in the trash");
  }
  restoreProjectDeletion(op, enqueue, deletionId, project.id);
};

export const undoProjectRestored: Inverse = ({ op, row }) => {
  const restored = parseData(row, ProjectRestoredData);
  const project = op.repos.projects.findById(row.targetId);
  if (!project) throw undoConflict(row, "the project was deleted since");
  const deletionId = op.repos.trash.findDeletion(restored.deletionId)
    ? restored.deletionId
    : createDeletion(op, project.id);
  moveProjectToTrash(op, project, restored.items, deletionId, restored.itemIds);
};

export const undoProjectReordered: Inverse = ({ op, row }) => {
  const { ids } = parseData(row, ReorderData);
  const { repos } = op;
  const current = repos.projects.list().map((p) => p.id);
  if (current.join(",") !== ids.to.join(",")) {
    throw undoConflict(row, "the projects were changed or reordered since");
  }
  repos.projects.setPositions(ids.from, op.runtime.now());
  recordActivity(op, {
    action: "project.reordered",
    targetKind: "project",
    targetId: "order",
    data: { ids: fieldChange(current, ids.from) },
  });
};
