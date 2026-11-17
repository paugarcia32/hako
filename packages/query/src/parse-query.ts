import type { ParsedQuery } from "./models/parsed-query.js";
import { parseFilter } from "./parse-filter.js";
import { splitTokens } from "./split-tokens.js";

const filterPattern = /^(-?)([a-z]+):(.+)$/is;

function unquote(text: string): string {
  return text.replaceAll('"', "").trim();
}

export function parseQuery(input: string): ParsedQuery {
  const parsed: ParsedQuery = { text: { terms: [], phrases: [] }, filters: [] };

  for (const token of splitTokens(input)) {
    if (token.startsWith('"')) {
      const phrase = unquote(token);
      if (phrase) parsed.text.phrases.push(phrase.replace(/\s+/gu, " "));
      continue;
    }

    const match = token.match(filterPattern);
    const value = match?.[3] ? unquote(match[3]) : "";
    const filter = match?.[2] && value ? parseFilter(match[2], value, match[1] === "-") : undefined;
    if (filter) {
      parsed.filters.push(filter);
      continue;
    }

    const term = unquote(token);
    if (term) parsed.text.terms.push(term);
  }

  return parsed;
}

export function hasText({ text }: ParsedQuery): boolean {
  return text.terms.length > 0 || text.phrases.length > 0;
}
