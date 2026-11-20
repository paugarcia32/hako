import { z } from "zod";

// Activity data of `item.note_set`: the user's note before and after (absent = no note).
export const NoteSetData = z.object({
  noteId: z.string(),
  from: z.string().optional(),
  to: z.string().optional(),
});
export type NoteSetData = z.infer<typeof NoteSetData>;
