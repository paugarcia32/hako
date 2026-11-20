import { z } from "zod";

export const noteAuthors = ["user", "agent"] as const;
export const NoteAuthor = z.enum(noteAuthors);
export type NoteAuthor = z.infer<typeof NoteAuthor>;
