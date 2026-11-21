import type { SearchSnippet } from "@hako/schemas";

const maxFindLength = 200;

// Where the item panel should land for a passage: a time for video, the text for everything else.
export function passageTarget(snippet: SearchSnippet): { at?: number; find?: string } {
  if (snippet.time !== undefined) return { at: Math.floor(snippet.time) };
  if (snippet.note) return {};
  const find = snippet.text.trim().slice(0, maxFindLength);
  return find ? { find } : {};
}
