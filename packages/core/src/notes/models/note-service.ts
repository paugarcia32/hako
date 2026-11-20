import type { NoteRecord } from "@hako/db";
import type { Actor } from "../../auth/models/actor.js";
import type { ItemNotes } from "./item-notes.js";

export type NoteService = {
  list(itemId: string): ItemNotes;
  // The user's own note; an empty body deletes it.
  setMine(actor: Actor, itemId: string, bodyMd: string): ItemNotes;
  // Agents (API keys) only add notes; they never edit or delete them.
  addAgentNote(actor: Actor, itemId: string, bodyMd: string): NoteRecord;
  // Only agent notes: the user clears their own note with an empty body.
  deleteAgentNote(actor: Actor, itemId: string, noteId: string): ItemNotes;
};
