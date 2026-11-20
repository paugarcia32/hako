import type { NoteAuthor } from "./note-author.js";

export type NoteRecord = {
  id: string;
  itemId: string;
  // `user`, or the `apiKey:<id>` ref of the agent.
  author: string;
  authorKind: NoteAuthor;
  authorName?: string;
  bodyMd: string;
  indexVersion?: number;
  createdAt: Date;
  updatedAt: Date;
};
