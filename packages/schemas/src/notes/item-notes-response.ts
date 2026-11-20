import { z } from "zod";
import { Note } from "./note.js";

export const ItemNotesResponse = z.object({
  mine: Note.optional(),
  // Newest first.
  agents: z.array(Note),
});
export type ItemNotesResponse = z.infer<typeof ItemNotesResponse>;
