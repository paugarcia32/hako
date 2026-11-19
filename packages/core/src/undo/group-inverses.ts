import type { ActivityData, ProjectRecord, TagRecord } from "@hako/db";
import { fieldChange } from "../activity/field-change.js";
import { recordActivity } from "../activity/record-activity.js";
import { DeletedGroupData } from "./models/deleted-group-data.js";
import type { Inverse } from "./models/inverse.js";
import type { InverseContext } from "./models/inverse-context.js";
import { NamedChangesData } from "./models/named-changes-data.js";
import { parseData, undoConflict } from "./undo-conflict.js";

type Named = { name: string; description?: string };

// Reverts `{ name, description }` changes after checking both still hold their `to` value.
function revertNamed<T extends Named>(
  ctx: InverseContext,
  current: T | undefined,
  nameTaken: (name: string) => boolean,
): { next: T; data: ActivityData } {
  const { row } = ctx;
  const changes = parseData(row, NamedChangesData);
  if (!current) throw undoConflict(row, `the ${row.targetType} was deleted since`);
  const changed = undoConflict(row, `${current.name} changed since`, current.name);
  const next: T = { ...current };
  const data: ActivityData = {};
  if (changes.name) {
    if (current.name !== changes.name.to) throw changed;
    const from = changes.name.from ?? current.name;
    if (nameTaken(from))
      throw undoConflict(row, `the name ${from} is used by another ${row.targetType}`);
    next.name = from;
    data.name = fieldChange(current.name, from);
  }
  if (changes.description) {
    if (current.description !== changes.description.to) throw changed;
    next.description = changes.description.from;
    data.description = fieldChange(current.description, changes.description.from);
  }
  return { next, data };
}

export const undoTagChanged: Inverse = (ctx) => {
  const { op, row } = ctx;
  const { repos } = op;
  const { next, data } = revertNamed(ctx, repos.tags.findById(row.targetId), (name) =>
    repos.tags.findByNames([name]).some((t) => t.id !== row.targetId),
  );
  repos.tags.save(next);
  recordActivity(op, {
    action: data.name ? "tag.renamed" : "tag.updated",
    targetType: "tag",
    targetId: row.targetId,
    data,
  });
};

export const undoTagDeleted: Inverse = ({ op, row }) => {
  const deleted = parseData(row, DeletedGroupData);
  const { repos } = op;
  if (repos.tags.findById(row.targetId) || repos.tags.findByNames([deleted.name]).length > 0) {
    throw undoConflict(row, `a tag named ${deleted.name} exists again`, deleted.name);
  }
  const tag: TagRecord = {
    id: row.targetId,
    name: deleted.name,
    createdAt: new Date(deleted.createdAt),
  };
  if (deleted.description) tag.description = deleted.description;
  repos.tags.insert(tag);
  repos.tags.addLinks(tag.id, deleted.itemIds, op.runtime.now());
  recordActivity(op, {
    action: "tag.created",
    targetType: "tag",
    targetId: tag.id,
    data: { name: tag.name, itemIds: deleted.itemIds },
  });
};

export const undoTagCreated: Inverse = ({ op, row }) => {
  const { repos } = op;
  const tag = repos.tags.findById(row.targetId);
  if (!tag) throw undoConflict(row, "the tag was deleted since");
  const itemIds = repos.tags.listItemIds(tag.id);
  repos.tags.delete(tag.id);
  const data: ActivityData = { name: tag.name, createdAt: tag.createdAt.toISOString(), itemIds };
  if (tag.description) data.description = tag.description;
  recordActivity(op, { action: "tag.deleted", targetType: "tag", targetId: tag.id, data });
};

export const undoProjectChanged: Inverse = (ctx) => {
  const { op, row } = ctx;
  const { repos } = op;
  const { next, data } = revertNamed(ctx, repos.projects.findById(row.targetId), (name) => {
    const taken = repos.projects.findByName(name);
    return taken !== undefined && taken.id !== row.targetId;
  });
  repos.projects.save({ ...next, updatedAt: op.runtime.now() });
  recordActivity(op, {
    action: data.name ? "project.renamed" : "project.updated",
    targetType: "project",
    targetId: row.targetId,
    data,
  });
};

export const undoProjectCreated: Inverse = ({ op, row }) => {
  const { repos } = op;
  const project = repos.projects.findById(row.targetId);
  if (!project) throw undoConflict(row, "the project was deleted since");
  if (repos.projects.countItems(project.id) > 0) {
    throw undoConflict(row, `${project.name} has items now`, project.name);
  }
  const itemIds = repos.items.listIdsInProject(project.id);
  repos.projects.delete(project.id);
  const data: ActivityData = {
    name: project.name,
    createdAt: project.createdAt.toISOString(),
    itemIds,
  };
  if (project.description) data.description = project.description;
  recordActivity(op, {
    action: "project.deleted",
    targetType: "project",
    targetId: project.id,
    data,
  });
};

export const undoProjectDeleted: Inverse = ({ op, row }) => {
  const deleted = parseData(row, DeletedGroupData);
  const { repos } = op;
  if (repos.projects.findById(row.targetId) || repos.projects.findByName(deleted.name)) {
    throw undoConflict(row, `a project named ${deleted.name} exists again`, deleted.name);
  }
  const project: ProjectRecord = {
    id: row.targetId,
    name: deleted.name,
    createdAt: new Date(deleted.createdAt),
    updatedAt: op.runtime.now(),
  };
  if (deleted.description) project.description = deleted.description;
  repos.projects.insert(project);
  repos.items.assignProject(deleted.itemIds, project.id);
  recordActivity(op, {
    action: "project.created",
    targetType: "project",
    targetId: project.id,
    data: { name: project.name },
  });
};
