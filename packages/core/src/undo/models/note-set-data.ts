import { z } from "zod";

export const NoteSetData = z.object({
  noteId: z.string(),
  from: z.string().optional(),
  to: z.string().optional(),
});
export type NoteSetData = z.infer<typeof NoteSetData>;
