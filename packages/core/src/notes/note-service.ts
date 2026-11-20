import type { Repositories } from "@hako/db";
import { assertLevel } from "../auth/assert-level.js";
import { assertUser } from "../auth/assert-user.js";
import { notFound, ValidationError } from "../errors.js";
import { requireLiveItem } from "../items/revise-item.js";
import { quote } from "../operations/quote.js";
import { withOperation } from "../operations/with-operation.js";
import type { ItemNotes } from "./models/item-notes.js";
import type { NoteService } from "./models/note-service.js";
import type { NoteServiceDeps } from "./models/note-service-deps.js";
import { addAgentNote, deleteNote, setUserNote } from "./note-actions.js";

function notesOf(repos: Repositories, itemId: string): ItemNotes {
  requireLiveItem(repos, itemId);
  const notes: ItemNotes = { agents: [] };
  for (const note of repos.notes.listForItem(itemId)) {
    if (note.authorKind === "user") notes.mine = note;
    else notes.agents.unshift(note);
  }
  return notes;
}

export function createNoteService(deps: NoteServiceDeps): NoteService {
  const { store } = deps;

  return {
    list(itemId) {
      return notesOf(store, itemId);
    },

    setMine(actor, itemId, bodyMd) {
      assertUser(actor);
      withOperation(deps, actor, "Edited the note", (op) => {
        const item = requireLiveItem(op.repos, itemId);
        const change = setUserNote(op, item, bodyMd);
        if (change === "edited") op.setLabel(`Edited the note of ${quote(item.title)}`);
        if (change === "deleted") op.setLabel(`Deleted the note of ${quote(item.title)}`);
      });
      return notesOf(store, itemId);
    },

    addAgentNote(actor, itemId, bodyMd) {
      assertLevel(actor, "add");
      return withOperation(deps, actor, "Added a note", (op) => {
        const item = requireLiveItem(op.repos, itemId);
        op.setLabel(`Added a note to ${quote(item.title)}`);
        return addAgentNote(op, item, bodyMd);
      });
    },

    deleteAgentNote(actor, itemId, noteId) {
      assertUser(actor);
      withOperation(deps, actor, "Deleted a note", (op) => {
        const item = requireLiveItem(op.repos, itemId);
        const note = op.repos.notes.find(noteId);
        if (!note || note.itemId !== item.id) throw notFound("note", noteId);
        if (note.authorKind === "user") {
          throw new ValidationError("user_note", "Clear your own note instead of deleting it", {
            id: noteId,
          });
        }
        deleteNote(op, item, note);
        op.setLabel(`Deleted a note by ${note.authorName ?? "an agent"}`);
      });
      return notesOf(store, itemId);
    },
  };
}
