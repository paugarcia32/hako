import type { SnippetMatch } from "./snippet-match.js";
import type { SnippetNote } from "./snippet-note.js";

export type SearchSnippet = {
  text: string;
  headingPath?: string;
  // The PDF page the text is on (1-based).
  page?: number;
  // The 1-based position of the passage among the item's content chunks.
  paragraph?: number;
  // The start in seconds of the transcript text the passage begins with.
  time?: number;
  // Set when the snippet comes from a note instead of the item's content.
  note?: SnippetNote;
  matches: SnippetMatch[];
};
