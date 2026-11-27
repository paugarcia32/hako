import type { ActivityData, SmartViewRecord } from "@hako/db";
import { fieldChange } from "../activity/field-change.js";
import { recordActivity } from "../activity/record-activity.js";
import type { Inverse } from "./models/inverse.js";
import { ReorderData } from "./models/reorder-data.js";
import { SmartViewSnapshotData } from "./models/smart-view-snapshot-data.js";
import { SmartViewUpdatedData } from "./models/smart-view-updated-data.js";
import { parseData, undoConflict } from "./undo-conflict.js";

function snapshot(view: SmartViewRecord): ActivityData {
  return {
    name: view.name,
    query: view.query,
    icon: view.icon,
    color: view.color,
    layout: view.layout,
    sort: view.sort,
    groupBy: view.groupBy,
    position: view.position,
    createdAt: view.createdAt.toISOString(),
  };
}

export const undoSmartViewCreated: Inverse = ({ op, row }) => {
  const view = op.repos.smartViews.findById(row.targetId);
  if (!view) throw undoConflict(row, "the view was deleted since");
  op.repos.smartViews.delete(view.id);
  recordActivity(op, {
    action: "smart_view.deleted",
    targetKind: "smart_view",
    targetId: view.id,
    data: snapshot(view),
  });
};

export const undoSmartViewDeleted: Inverse = ({ op, row }) => {
  const deleted = parseData(row, SmartViewSnapshotData);
  const { repos } = op;
  if (repos.smartViews.findById(row.targetId) || repos.smartViews.findByName(deleted.name)) {
    throw undoConflict(row, `a view named ${deleted.name} exists again`, deleted.name);
  }
  const view: SmartViewRecord = {
    ...deleted,
    id: row.targetId,
    createdAt: new Date(deleted.createdAt),
    updatedAt: op.runtime.now(),
  };
  repos.smartViews.insert(view);
  recordActivity(op, {
    action: "smart_view.created",
    targetKind: "smart_view",
    targetId: view.id,
    data: { name: view.name, query: view.query },
  });
};

export const undoSmartViewUpdated: Inverse = ({ op, row }) => {
  const changes = parseData(row, SmartViewUpdatedData);
  const { repos } = op;
  const current = repos.smartViews.findById(row.targetId);
  if (!current) throw undoConflict(row, "the view was deleted since");
  const next: SmartViewRecord = { ...current, updatedAt: op.runtime.now() };
  const data: ActivityData = {};
  const fields = ["name", "query", "icon", "color", "layout", "sort", "groupBy"] as const;
  for (const field of fields) {
    const change = changes[field];
    if (!change) continue;
    if (current[field] !== change.to || change.from === undefined) {
      throw undoConflict(row, `${current.name} changed since`, current.name);
    }
    data[field] = fieldChange(current[field], change.from);
  }
  if (changes.name?.from !== undefined) next.name = changes.name.from;
  if (changes.query?.from !== undefined) next.query = changes.query.from;
  if (changes.icon?.from !== undefined) next.icon = changes.icon.from;
  if (changes.color?.from !== undefined) next.color = changes.color.from;
  if (changes.layout?.from !== undefined) next.layout = changes.layout.from;
  if (changes.sort?.from !== undefined) next.sort = changes.sort.from;
  if (changes.groupBy?.from !== undefined) next.groupBy = changes.groupBy.from;
  const taken = repos.smartViews.findByName(next.name);
  if (taken && taken.id !== current.id) {
    throw undoConflict(row, `the name ${next.name} is used by another view`, next.name);
  }
  repos.smartViews.save(next);
  recordActivity(op, {
    action: "smart_view.updated",
    targetKind: "smart_view",
    targetId: current.id,
    data,
  });
};

export const undoSmartViewReordered: Inverse = ({ op, row }) => {
  const { ids } = parseData(row, ReorderData);
  const { repos } = op;
  const current = repos.smartViews.list().map((v) => v.id);
  if (current.join(",") !== ids.to.join(",")) {
    throw undoConflict(row, "the views were changed or reordered since");
  }
  repos.smartViews.setPositions(ids.from, op.runtime.now());
  recordActivity(op, {
    action: "smart_view.reordered",
    targetKind: "smart_view",
    targetId: "order",
    data: { ids: fieldChange(current, ids.from) },
  });
};
