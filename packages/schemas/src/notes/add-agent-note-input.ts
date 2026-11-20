import { z } from "zod";
import { NoteBody } from "./note-body.js";

export const AddAgentNoteInput = z.object({ bodyMd: NoteBody.min(1) });
export type AddAgentNoteInput = z.infer<typeof AddAgentNoteInput>;
