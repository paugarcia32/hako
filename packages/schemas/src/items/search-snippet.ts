import { z } from "zod";
import { SnippetNote } from "../notes/snippet-note.js";
import { SnippetMatch } from "./snippet-match.js";

export const SearchSnippet = z.object({
  text: z.string(),
  headingPath: z.string().optional(),
  // The PDF page the text is on (1-based).
  page: z.number().int().positive().optional(),
  // Set when the snippet comes from a note instead of the item's content.
  note: SnippetNote.optional(),
  matches: z.array(SnippetMatch),
});
export type SearchSnippet = z.infer<typeof SearchSnippet>;
