import type { ActivityAction } from "../activity/models/activity-action.js";
import {
  undoProjectChanged,
  undoProjectCreated,
  undoProjectDeleted,
  undoTagChanged,
  undoTagCreated,
  undoTagDeleted,
} from "./group-inverses.js";
import {
  undoItemCreated,
  undoItemDeleted,
  undoItemRestored,
  undoItemUpdated,
} from "./item-inverses.js";
import type { Inverse } from "./models/inverse.js";
import {
  undoSmartViewCreated,
  undoSmartViewDeleted,
  undoSmartViewReordered,
  undoSmartViewUpdated,
} from "./smart-view-inverses.js";

export const notUndoable = "not_undoable";

// Every action has an inverse or is explicitly not undoable (the UI confirms those instead).
export const inverses: Record<ActivityAction, Inverse | typeof notUndoable> = {
  "item.created": undoItemCreated,
  "item.updated": undoItemUpdated,
  "item.refetch_requested": notUndoable,
  "item.deleted": undoItemDeleted,
  "item.restored": undoItemRestored,
  "trash.purged": notUndoable,
  "project.created": undoProjectCreated,
  "project.renamed": undoProjectChanged,
  "project.updated": undoProjectChanged,
  "project.deleted": undoProjectDeleted,
  "tag.created": undoTagCreated,
  "tag.renamed": undoTagChanged,
  "tag.updated": undoTagChanged,
  "tag.deleted": undoTagDeleted,
  "smart_view.created": undoSmartViewCreated,
  "smart_view.updated": undoSmartViewUpdated,
  "smart_view.deleted": undoSmartViewDeleted,
  "smart_view.reordered": undoSmartViewReordered,
  "settings.updated": notUndoable,
};
