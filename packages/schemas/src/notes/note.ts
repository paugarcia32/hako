import { z } from "zod";
import { NoteAuthor } from "./note-author.js";

export const Note = z.object({
  id: z.string(),
  author: NoteAuthor,
  authorName: z.string().optional(),
  bodyMd: z.string(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type Note = z.infer<typeof Note>;
