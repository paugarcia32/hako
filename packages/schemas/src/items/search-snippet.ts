import { z } from "zod";
import { SnippetMatch } from "./snippet-match.js";

export const SearchSnippet = z.object({
  text: z.string(),
  headingPath: z.string().optional(),
  matches: z.array(SnippetMatch),
});
export type SearchSnippet = z.infer<typeof SearchSnippet>;
