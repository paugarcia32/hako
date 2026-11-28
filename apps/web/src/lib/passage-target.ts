import type { SearchSnippet } from "@hako/schemas";

const maxFindLength = 200;

export function passageTarget(snippet: SearchSnippet): { at?: number; find?: string } {
  if (snippet.time !== undefined) return { at: Math.floor(snippet.time) };
  if (snippet.note) return {};
  const find = snippet.text.trim().slice(0, maxFindLength);
  return find ? { find } : {};
}
