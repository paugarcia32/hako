import type { NoteRecord } from "@hako/db";
import type { Actor } from "../../auth/models/actor.js";
import type { ItemNotes } from "./item-notes.js";

export type NoteService = {
  list(itemId: string): ItemNotes;
  setMine(actor: Actor, itemId: string, bodyMd: string): ItemNotes;
  addAgentNote(actor: Actor, itemId: string, bodyMd: string): NoteRecord;
  deleteAgentNote(actor: Actor, itemId: string, noteId: string): ItemNotes;
};
