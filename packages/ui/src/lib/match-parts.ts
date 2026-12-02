import type { MatchPart } from "../models/match-part.js";

// Splits a label into the characters a palette query matched, in order, and the rest.
export function matchParts(label: string, query: string): MatchPart[] {
  const wanted = query.trim().toLowerCase().replace(/\s+/g, "");
  if (!wanted) return [{ text: label, match: false }];
  const parts: MatchPart[] = [];
  let next = 0;
  for (const char of label) {
    const match = next < wanted.length && char.toLowerCase() === wanted[next];
    if (match) next += 1;
    const last = parts.at(-1);
    if (last && last.match === match) last.text += char;
    else parts.push({ text: char, match });
  }
  return next === wanted.length ? parts : [{ text: label, match: false }];
}
