import type { ActivityRecord } from "@hako/db";
import type { OperationChange } from "@hako/schemas";
import type { z } from "zod";
import type { ActivityAction } from "../activity/models/activity-action.js";
import { EntryStatesData } from "../feeds/models/entry-states-data.js";
import { TagMergedData } from "../tags/models/tag-merged-data.js";
import { ItemCreatedData } from "../undo/models/item-created-data.js";
import { ItemImageChangedData } from "../undo/models/item-image-changed-data.js";
import { ItemUpdatedData } from "../undo/models/item-updated-data.js";
import { NoteAddedData } from "../undo/models/note-added-data.js";
import { NoteDeletedData } from "../undo/models/note-deleted-data.js";
import { NoteSetData } from "../undo/models/note-set-data.js";
import { ReorderData } from "../undo/models/reorder-data.js";
import { fieldChanges } from "./field-changes.js";
import type { Describer } from "./models/describer.js";

function parsed<T extends z.ZodType>(row: ActivityRecord, schema: T): z.infer<T> | undefined {
  const result = schema.safeParse(row.data);
  return result.success ? result.data : undefined;
}

const created: Describer = ({ target }) => [{ kind: "created", target }];
const deleted: Describer = ({ target }) => [{ kind: "deleted", target }];
const restored: Describer = ({ target }) => [{ kind: "restored", target }];

function summary(text: string): Describer {
  return ({ target }) => [{ kind: "summary", target, text }];
}

function fields(skip: readonly string[] = []): Describer {
  return ({ row, target }) => {
    const changed = fieldChanges(row.data, skip);
    return changed.length > 0 ? [{ kind: "fields", target, fields: changed }] : [];
  };
}

// Shown by the `moved` and `tags` changes, or internal to the fetch rules.
const itemFieldsShownApart = ["projectId", "tags", "titleSource", "editedFields"] as const;

// A save records only the tags it had to create; the item's other tags were already there.
const itemCreated: Describer = (ctx) => {
  const createdTags = parsed(ctx.row, ItemCreatedData)?.createdTags ?? [];
  const changes = created(ctx);
  if (createdTags.length > 0) {
    changes.push({
      kind: "tags",
      target: ctx.target,
      added: [],
      removed: [],
      created: createdTags,
    });
  }
  return changes;
};

const itemUpdated: Describer = (ctx) => {
  const { row, target, ref } = ctx;
  const changes = fields(itemFieldsShownApart)(ctx);
  const data = parsed(row, ItemUpdatedData);
  if (data?.projectId) {
    const { from, to } = data.projectId;
    changes.push({
      kind: "moved",
      target,
      ...(from && { from: ref("project", from) }),
      ...(to && { to: ref("project", to) }),
    });
  }
  if (data?.tags) {
    const { added, removed, created = [] } = data.tags;
    changes.push({ kind: "tags", target, added, removed, created });
  }
  return changes;
};

const noteSet: Describer = ({ row, target }) => {
  const data = parsed(row, NoteSetData);
  return [
    {
      kind: "note",
      target,
      action: "set",
      ...(data?.to !== undefined && { text: data.to }),
      ...(data?.from !== undefined && { previous: data.from }),
    },
  ];
};

// The note's text while it exists, else from the row its deletion kept.
const noteAdded: Describer = ({ row, target, repos }) => {
  const noteId = parsed(row, NoteAddedData)?.noteId;
  const note = noteId ? repos.notes.find(noteId) : undefined;
  const deletion = repos.activity.findLatest("item.note_deleted", row.targetId);
  const kept = deletion && NoteDeletedData.safeParse(deletion.data).data;
  const text = note?.bodyMd ?? (kept?.noteId === noteId ? kept?.bodyMd : undefined);
  return [{ kind: "note", target, action: "added", ...(text !== undefined && { text }) }];
};

const noteDeleted: Describer = ({ row, target }) => {
  const text = parsed(row, NoteDeletedData)?.bodyMd;
  return [{ kind: "note", target, action: "deleted", ...(text !== undefined && { text }) }];
};

const imageChanged: Describer = ({ row, target, repos }) => {
  const data = parsed(row, ItemImageChangedData);
  const stored = (id: string | undefined) => (id && repos.assets.find(id) ? id : undefined);
  const from = stored(data?.from);
  const to = stored(data?.to);
  return [{ kind: "image", target, ...(from && { from }), ...(to && { to }) }];
};

const tagMerged: Describer = ({ row, target }) => {
  const data = parsed(row, TagMergedData);
  return [
    {
      kind: "merged",
      target,
      sources: data?.sources.map((source) => source.name) ?? [],
      itemCount: data?.gainedItemIds.length ?? 0,
    },
  ];
};

function reordered(targetType: "project" | "smart_view"): Describer {
  return ({ row }) => [
    { kind: "reordered", targetType, count: parsed(row, ReorderData)?.ids.to.length ?? 0 },
  ];
}

function entries(action: Extract<OperationChange, { kind: "entries" }>["action"]): Describer {
  return ({ row, target }) => [
    { kind: "entries", target, action, count: parsed(row, EntryStatesData)?.ids.length ?? 1 },
  ];
}

// Every action can be shown, like every action has an inverse (`undo/inverses.ts`).
export const describers: Record<ActivityAction, Describer> = {
  "item.created": itemCreated,
  "item.updated": itemUpdated,
  "item.refetch_requested": summary("Asked to fetch it again"),
  "item.content_set": summary("Changed the text"),
  "item.fields_reset": summary("Went back to the fetched values"),
  "item.note_set": noteSet,
  "item.note_added": noteAdded,
  "item.note_deleted": noteDeleted,
  "item.image_set": imageChanged,
  "item.image_removed": imageChanged,
  "item.deleted": deleted,
  "item.restored": restored,
  "trash.purged": summary("Deleted forever"),
  "project.created": created,
  "project.renamed": fields(),
  "project.updated": fields(),
  "project.deleted": deleted,
  "project.restored": restored,
  "project.reordered": reordered("project"),
  "tag.created": created,
  "tag.renamed": fields(),
  "tag.updated": fields(),
  "tag.deleted": deleted,
  "tag.merged": tagMerged,
  "tag.accepted": fields(),
  "tag.rejected": summary("Rejected the suggested tag"),
  "tag.duplicate_dismissed": summary("Kept two similar tags apart"),
  "smart_view.created": created,
  "smart_view.updated": fields(),
  "smart_view.deleted": deleted,
  "smart_view.reordered": reordered("smart_view"),
  "settings.updated": fields(),
  "feed.subscribed": created,
  "feed.updated": fields(["projectId"]),
  "feed.unsubscribed": deleted,
  "feed_entry.read": entries("read"),
  "feed_entry.dismissed": entries("dismissed"),
  "feed_entry.undismissed": entries("undismissed"),
  "feed_entry.saved": entries("saved"),
  "job.retried": summary("Retried the job"),
  "job.cancelled": summary("Cancelled the job"),
  "job.dismissed": summary("Dismissed the job"),
  "import.started": summary("Started importing bookmarks"),
  "import.completed": summary("Imported bookmarks"),
  "export.created": summary("Exported the library"),
};
