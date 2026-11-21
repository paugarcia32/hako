import type { SnippetMatch } from "./snippet-match.js";
import type { SnippetNote } from "./snippet-note.js";

export type SearchSnippet = {
  text: string;
  headingPath?: string;
  // The PDF page the text is on (1-based).
  page?: number;
  // Set when the snippet comes from a note instead of the item's content.
  note?: SnippetNote;
  matches: SnippetMatch[];
};
