import { z } from "zod";
import { SnippetNote } from "../notes/snippet-note.js";
import { SnippetMatch } from "./snippet-match.js";

export const SearchSnippet = z.object({
  text: z.string(),
  headingPath: z.string().optional(),
  page: z.number().int().positive().optional(),
  paragraph: z.number().int().positive().optional(),
  time: z.number().nonnegative().optional(),
  note: SnippetNote.optional(),
  matches: z.array(SnippetMatch),
});
export type SearchSnippet = z.infer<typeof SearchSnippet>;
