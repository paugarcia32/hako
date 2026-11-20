import { z } from "zod";
import { NoteBody } from "./note-body.js";

// An empty body deletes the note.
export const SetUserNoteInput = z.object({ bodyMd: NoteBody });
export type SetUserNoteInput = z.infer<typeof SetUserNoteInput>;
