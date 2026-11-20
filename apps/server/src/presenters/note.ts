import type { ItemNotes } from "@hako/core/notes";
import type { NoteRecord } from "@hako/db";
import type { ItemNotesResponse, Note } from "@hako/schemas";

export function toNote(note: NoteRecord): Note {
  const body: Note = {
    id: note.id,
    author: note.authorKind,
    bodyMd: note.bodyMd,
    createdAt: note.createdAt.toISOString(),
    updatedAt: note.updatedAt.toISOString(),
  };
  if (note.authorName) body.authorName = note.authorName;
  return body;
}

export function toItemNotes({ mine, agents }: ItemNotes): ItemNotesResponse {
  const body: ItemNotesResponse = { agents: agents.map(toNote) };
  if (mine) body.mine = toNote(mine);
  return body;
}
