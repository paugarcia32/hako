import type { NoteRecord } from "@hako/db";

export type ItemNotes = {
  mine?: NoteRecord;
  // Newest first.
  agents: NoteRecord[];
};
