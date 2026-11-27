import type { ItemRecord, NoteRecord } from "@hako/db";
import { chunkerVersion } from "@hako/extractors";
import { actorRef } from "../activity/actor-ref.js";
import { recordActivity } from "../activity/record-activity.js";
import { ForbiddenError } from "../errors.js";
import type { OperationScope } from "../operations/models/operation-scope.js";
import type { NoteDeletedData } from "../undo/models/note-deleted-data.js";
import type { NoteSetData } from "../undo/models/note-set-data.js";
import type { NoteChange } from "./models/note-change.js";
import { indexNote, putUserNote } from "./note-text.js";

// Says what happened, or undefined when the note already had this text.
export function setUserNote(
  op: OperationScope,
  item: ItemRecord,
  bodyMd: string,
): NoteChange | undefined {
  const { repos, runtime } = op;
  const text = bodyMd.trim();
  const current = repos.notes.findUserNote(item.id);
  if ((current?.bodyMd ?? "") === text) return undefined;

  const noteId = current?.id ?? runtime.newId();
  if (text) putUserNote(repos, item.id, noteId, text, runtime.now());
  else repos.notes.delete(noteId);

  const data: NoteSetData = { noteId };
  if (current) data.from = current.bodyMd;
  if (text) data.to = text;
  recordActivity(op, { action: "item.note_set", targetKind: "item", targetId: item.id, data });
  return text ? "edited" : "deleted";
}

export function addAgentNote(op: OperationScope, item: ItemRecord, bodyMd: string): NoteRecord {
  const { repos, runtime, actor } = op;
  if (actor.kind !== "apiKey") {
    throw new ForbiddenError("api_key_required", "Only agents add notes this way");
  }
  const now = runtime.now();
  const id = runtime.newId();
  const note: NoteRecord = {
    id,
    itemId: item.id,
    author: actorRef(actor),
    authorKind: "agent",
    authorName: actor.name,
    bodyMd: bodyMd.trim(),
    indexVersion: chunkerVersion,
    createdAt: now,
    updatedAt: now,
  };
  repos.notes.insert(note);
  indexNote(repos, note);
  recordActivity(op, {
    action: "item.note_added",
    targetKind: "item",
    targetId: item.id,
    data: { noteId: id },
  });
  return note;
}

export function deleteNote(op: OperationScope, item: ItemRecord, note: NoteRecord): void {
  op.repos.notes.delete(note.id);
  const data: NoteDeletedData = {
    noteId: note.id,
    author: note.author,
    bodyMd: note.bodyMd,
    createdAt: note.createdAt.getTime(),
    updatedAt: note.updatedAt.getTime(),
  };
  if (note.authorName) data.authorName = note.authorName;
  recordActivity(op, { action: "item.note_deleted", targetKind: "item", targetId: item.id, data });
}

// A note given when saving: the user's goes to their note (after what is there), an agent's
// becomes a new agent note. Other actors (feeds) don't write notes.
export function attachNote(op: OperationScope, item: ItemRecord, bodyMd: string): void {
  if (op.actor.kind === "user") {
    const current = op.repos.notes.findUserNote(item.id)?.bodyMd;
    setUserNote(op, item, current ? `${current}\n\n${bodyMd.trim()}` : bodyMd);
  } else if (op.actor.kind === "apiKey") {
    addAgentNote(op, item, bodyMd);
  }
}
