import { z } from "zod";
import { NoteAuthor } from "./note-author.js";

export const SnippetNote = z.object({ author: NoteAuthor, authorName: z.string().optional() });
export type SnippetNote = z.infer<typeof SnippetNote>;
