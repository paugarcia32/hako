import type { NoteRecord } from "./note-record.js";
import type { NoteRow } from "./note-row.js";

export type NotesRepository = {
  find(id: string): NoteRecord | undefined;
  findUserNote(itemId: string): NoteRecord | undefined;
  listForItem(itemId: string): NoteRecord[];
  listItemIdsIndexedBefore(version: number): string[];
  insert(row: NoteRow): void;
  setBody(id: string, bodyMd: string, updatedAt: Date, indexVersion: number): void;
  setIndexVersion(id: string, version: number): void;
  delete(id: string): void;
};
