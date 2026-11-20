import { z } from "zod";

export const maxNoteLength = 100_000;

export const NoteBody = z.string().trim().max(maxNoteLength);
export type NoteBody = z.infer<typeof NoteBody>;
