import type { SnippetMatch } from "../models/snippet-match.js";

export const matchStart = "\u{E000}";
export const matchEnd = "\u{E001}";

export function parseSnippet(marked: string): { text: string; matches: SnippetMatch[] } {
  const matches: SnippetMatch[] = [];
  let text = "";
  let start: number | undefined;
  for (const char of marked) {
    if (char === matchStart) {
      start = text.length;
    } else if (char === matchEnd) {
      if (start !== undefined && text.length > start) {
        matches.push({ start, length: text.length - start });
      }
      start = undefined;
    } else {
      text += char;
    }
  }
  return { text, matches };
}
