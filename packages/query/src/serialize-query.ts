import type { ParsedQuery } from "./models/parsed-query.js";
import type { QueryFilter } from "./models/query-filter.js";
import { parseFilterToken } from "./parse-query.js";
import { quoteFilterValue } from "./quote-filter-value.js";

function filterKey(filter: QueryFilter): string {
  switch (filter.kind) {
    case "noProject":
      return "no:project";
    case "untagged":
      return "is:untagged";
    case "failed":
      return "is:failed";
    case "limited":
      return "is:limited";
    default:
      return `${filter.kind}:${filter.values.map(quoteFilterValue).join(",")}`;
  }
}

export function serializeFilter(filter: QueryFilter): string {
  return `${filter.negated ? "-" : ""}${filterKey(filter)}`;
}

// A term with spaces, or one that would read back as a filter, keeps a quote after its first
// character: the token is still a term and the quotes are dropped when parsing.
function serializeTerm(term: string): string {
  if (/\s/u.test(term) || parseFilterToken(term)) return `${term.slice(0, 1)}"${term.slice(1)}"`;
  return term;
}

export function serializeQuery({ text, filters }: ParsedQuery): string {
  return [
    ...text.terms.map(serializeTerm),
    ...text.phrases.map((phrase) => `"${phrase}"`),
    ...filters.map(serializeFilter),
  ].join(" ");
}
