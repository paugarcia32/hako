import type { ActivityAction } from "../activity/models/activity-action.js";
import { undoEntryStates, undoFeedSubscribed, undoFeedUpdated } from "./feed-inverses.js";
import { undoItemImageChanged } from "./image-inverses.js";
import {
  undoItemContentSet,
  undoItemCreated,
  undoItemDeleted,
  undoItemRestored,
  undoItemUpdated,
} from "./item-inverses.js";
import type { Inverse } from "./models/inverse.js";
import { undoNoteAdded, undoNoteDeleted, undoNoteSet } from "./note-inverses.js";
import {
  undoProjectChanged,
  undoProjectCreated,
  undoProjectDeleted,
  undoProjectReordered,
  undoProjectRestored,
} from "./project-inverses.js";
import {
  undoSmartViewCreated,
  undoSmartViewDeleted,
  undoSmartViewReordered,
  undoSmartViewUpdated,
} from "./smart-view-inverses.js";
import {
  undoDuplicateDismissed,
  undoTagAccepted,
  undoTagChanged,
  undoTagCreated,
  undoTagDeleted,
  undoTagMerged,
} from "./tag-inverses.js";

export const notUndoable = "not_undoable";

// Every action has an inverse or is explicitly not undoable (the UI confirms those instead).
export const inverses: Record<ActivityAction, Inverse | typeof notUndoable> = {
  "item.created": undoItemCreated,
  "item.updated": undoItemUpdated,
  "item.refetch_requested": notUndoable,
  "item.content_set": undoItemContentSet,
  "item.fields_reset": notUndoable,
  "item.note_set": undoNoteSet,
  "item.note_added": undoNoteAdded,
  "item.note_deleted": undoNoteDeleted,
  "item.image_set": undoItemImageChanged,
  "item.image_removed": undoItemImageChanged,
  "item.deleted": undoItemDeleted,
  "item.restored": undoItemRestored,
  "trash.purged": notUndoable,
  "project.created": undoProjectCreated,
  "project.renamed": undoProjectChanged,
  "project.updated": undoProjectChanged,
  "project.deleted": undoProjectDeleted,
  "project.restored": undoProjectRestored,
  "project.reordered": undoProjectReordered,
  "tag.created": undoTagCreated,
  "tag.renamed": undoTagChanged,
  "tag.updated": undoTagChanged,
  "tag.deleted": undoTagDeleted,
  "tag.merged": undoTagMerged,
  "tag.accepted": undoTagAccepted,
  "tag.rejected": undoTagDeleted,
  "tag.duplicate_dismissed": undoDuplicateDismissed,
  "smart_view.created": undoSmartViewCreated,
  "smart_view.updated": undoSmartViewUpdated,
  "smart_view.deleted": undoSmartViewDeleted,
  "smart_view.reordered": undoSmartViewReordered,
  "settings.updated": notUndoable,
  "feed.subscribed": undoFeedSubscribed,
  "feed.updated": undoFeedUpdated,
  "feed.unsubscribed": notUndoable,
  "feed_entry.read": undoEntryStates,
  "feed_entry.dismissed": undoEntryStates,
  "feed_entry.undismissed": undoEntryStates,
  "feed_entry.saved": undoEntryStates,
  "job.retried": notUndoable,
  "job.cancelled": notUndoable,
  "job.dismissed": notUndoable,
  // An import is taken back from its page (move its items to the trash), not as one undo.
  "import.started": notUndoable,
  "import.completed": notUndoable,
  // An export changes nothing in the library.
  "export.created": notUndoable,
};
