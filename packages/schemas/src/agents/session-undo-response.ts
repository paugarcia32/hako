import { z } from "zod";
import { SkippedUndo } from "./skipped-undo.js";

export const SessionUndoResponse = z.object({
  undone: z.array(z.string()),
  skipped: z.array(SkippedUndo),
});
export type SessionUndoResponse = z.infer<typeof SessionUndoResponse>;
