import { indexNote, putUserNote } from "../notes/note-text.js";
import { quote } from "../operations/quote.js";
import type { Inverse } from "./models/inverse.js";
import { NoteAddedData } from "./models/note-added-data.js";
import { NoteDeletedData } from "./models/note-deleted-data.js";
import { NoteSetData } from "./models/note-set-data.js";
import { parseData, undoConflict } from "./undo-conflict.js";

export const undoNoteSet: Inverse = ({ op, row }) => {
  const data = parseData(row, NoteSetData);
  const { repos } = op;
  const item = repos.items.findById(row.targetId);
  if (!item) throw undoConflict(row, "the item was deleted since");
  const current = repos.notes.findUserNote(item.id);
  if (current?.bodyMd !== data.to) {
    throw undoConflict(row, `the note of ${quote(item.title)} changed since`, item.title);
  }
  if (data.from === undefined) {
    if (current) repos.notes.delete(current.id);
    return;
  }
  putUserNote(repos, item.id, data.noteId, data.from, op.runtime.now());
};

export const undoNoteAdded: Inverse = ({ op, row }) => {
  const { noteId } = parseData(row, NoteAddedData);
  if (!op.repos.notes.find(noteId)) throw undoConflict(row, "the note was deleted since");
  op.repos.notes.delete(noteId);
};

export const undoNoteDeleted: Inverse = ({ op, row }) => {
  const data = parseData(row, NoteDeletedData);
  const { repos } = op;
  if (!repos.items.findById(row.targetId)) throw undoConflict(row, "the item was deleted since");
  if (repos.notes.find(data.noteId)) throw undoConflict(row, "the note is back already");
  const note = {
    id: data.noteId,
    itemId: row.targetId,
    author: data.author,
    bodyMd: data.bodyMd,
    createdAt: new Date(data.createdAt),
    updatedAt: new Date(data.updatedAt),
    ...(data.authorName !== undefined && { authorName: data.authorName }),
  };
  repos.notes.insert(note);
  indexNote(repos, note);
};
