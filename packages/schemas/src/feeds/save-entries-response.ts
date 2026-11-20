import { z } from "zod";
import { SavedEntry } from "./saved-entry.js";

export const SaveEntriesResponse = z.object({ saved: z.array(SavedEntry) });
export type SaveEntriesResponse = z.infer<typeof SaveEntriesResponse>;
