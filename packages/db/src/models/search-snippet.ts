import type { SnippetMatch } from "./snippet-match.js";
import type { SnippetNote } from "./snippet-note.js";

export type SearchSnippet = {
  text: string;
  headingPath?: string;
  page?: number;
  paragraph?: number;
  time?: number;
  note?: SnippetNote;
  matches: SnippetMatch[];
};
