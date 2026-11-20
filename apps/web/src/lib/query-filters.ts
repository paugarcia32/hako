import {
  type ParsedQuery,
  parseQuery,
  type QueryFilter,
  QueryItemType,
  QueryStatus,
  serializeQuery,
} from "@hako/query";
import type { FilterDraft } from "../models/filter-draft.js";

export function toDraft(filter: QueryFilter): FilterDraft {
  return {
    kind: filter.kind,
    values: "values" in filter ? [...filter.values] : [],
    negated: filter.negated,
  };
}

function draftAsFilter({ kind, values, negated }: FilterDraft): QueryFilter {
  switch (kind) {
    case "noProject":
    case "untagged":
    case "failed":
    case "limited":
      return { kind, negated };
    case "status":
      return { kind, negated, values: values.flatMap((v) => QueryStatus.safeParse(v).data ?? []) };
    case "type":
      return {
        kind,
        negated,
        values: values.flatMap((v) => QueryItemType.safeParse(v).data ?? []),
      };
    default:
      return { kind, negated, values };
  }
}

// Goes through the parser so a draft gets the same rules as typed text (empty values drop it).
export function fromDraft(draft: FilterDraft): QueryFilter | undefined {
  const query = serializeQuery({
    text: { terms: [], phrases: [] },
    filters: [draftAsFilter(draft)],
  });
  return parseQuery(query).filters[0];
}

export function withFilters(query: ParsedQuery, filters: QueryFilter[]): string {
  return serializeQuery({ ...query, filters });
}
