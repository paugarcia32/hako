import type { ParsedQuery } from "./models/parsed-query.js";
import { parseFilter } from "./parse-filter.js";
import { splitTokens } from "./split-tokens.js";
import { splitValues } from "./split-values.js";

export const filterPattern = /^(-?)([a-z]+):(.+)$/is;

function unquote(text: string): string {
  return text.replaceAll('"', "").trim();
}

export function parseFilterToken(token: string) {
  const match = token.match(filterPattern);
  if (!match?.[2] || !match[3]) return undefined;
  return parseFilter(match[2], splitValues(match[3]), match[1] === "-");
}

export function parseQuery(input: string): ParsedQuery {
  const parsed: ParsedQuery = { text: { terms: [], phrases: [] }, filters: [] };

  for (const token of splitTokens(input)) {
    if (token.startsWith('"')) {
      const phrase = unquote(token);
      if (phrase) parsed.text.phrases.push(phrase.replace(/\s+/gu, " "));
      continue;
    }

    const filter = parseFilterToken(token);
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

export function isEmptyQuery(query: ParsedQuery): boolean {
  return !hasText(query) && query.filters.length === 0;
}
