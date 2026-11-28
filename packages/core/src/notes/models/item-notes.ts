import type { NoteRecord } from "@hako/db";

export type ItemNotes = {
  mine?: NoteRecord;
  agents: NoteRecord[];
};
