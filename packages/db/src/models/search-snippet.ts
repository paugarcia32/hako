import type { SnippetMatch } from "./snippet-match.js";

export type SearchSnippet = {
  text: string;
  headingPath?: string;
  matches: SnippetMatch[];
};
