import type { FtsMatch } from "../models/fts-match.js";
import type { SearchText } from "../models/search-text.js";

const searchable = /[\p{L}\p{N}]/u;

// A one-letter prefix matches most of the library, so it is only searched as a whole word.
const minPrefixLength = 2;

function quote(text: string): string {
  return `"${text.replaceAll('"', '""')}"`;
}

// Every term and phrase is quoted, so FTS5 syntax typed by the user (AND, NEAR, *, -, quotes)
// is searched as plain words.
export function ftsMatch({ terms, phrases }: SearchText): FtsMatch | undefined {
  const words = terms.filter((t) => searchable.test(t));
  const each = [
    ...words.map((term, i) =>
      i === words.length - 1 && [...term].length >= minPrefixLength
        ? `${quote(term)}*`
        : quote(term),
    ),
    ...phrases.filter((p) => searchable.test(p)).map(quote),
  ];
  if (each.length === 0) return undefined;
  return { each, any: each.join(" OR ") };
}
