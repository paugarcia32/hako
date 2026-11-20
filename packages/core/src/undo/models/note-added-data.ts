import { z } from "zod";

export const NoteAddedData = z.object({ noteId: z.string() });
export type NoteAddedData = z.infer<typeof NoteAddedData>;
