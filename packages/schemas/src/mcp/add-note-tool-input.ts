import { z } from "zod";
import { AddAgentNoteInput } from "../notes/add-agent-note-input.js";

export const AddNoteToolInput = AddAgentNoteInput.extend({ itemId: z.string().min(1) });
export type AddNoteToolInput = z.infer<typeof AddNoteToolInput>;
