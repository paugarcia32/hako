import { z } from "zod";

export const NoteDeletedData = z.object({
  noteId: z.string(),
  author: z.string(),
  authorName: z.string().optional(),
  bodyMd: z.string(),
  createdAt: z.number(),
  updatedAt: z.number(),
});
export type NoteDeletedData = z.infer<typeof NoteDeletedData>;
