import { type NoteRecord, type Repositories, userNoteAuthor } from "@hako/db";
import { chunkerVersion } from "@hako/extractors";
import { toNewChunks } from "../search/to-new-chunks.js";

export function indexNote(repos: Repositories, note: Pick<NoteRecord, "id" | "itemId" | "bodyMd">) {
  repos.chunks.replaceForNote(note, toNewChunks(note.bodyMd));
  repos.notes.setIndexVersion(note.id, chunkerVersion);
}

// Writes the user's note (creating it with `noteId` when there is none) and indexes it.
export function putUserNote(
  repos: Repositories,
  itemId: string,
  noteId: string,
  bodyMd: string,
  now: Date,
): void {
  const current = repos.notes.findUserNote(itemId);
  if (current) {
    repos.notes.setBody(current.id, bodyMd, now, chunkerVersion);
    indexNote(repos, { ...current, bodyMd });
    return;
  }
  repos.notes.insert({
    id: noteId,
    itemId,
    author: userNoteAuthor,
    bodyMd,
    createdAt: now,
    updatedAt: now,
  });
  indexNote(repos, { id: noteId, itemId, bodyMd });
}
