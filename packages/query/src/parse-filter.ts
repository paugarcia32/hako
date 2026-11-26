import { flagFilterKindFor } from "./filter-flags.js";
import type { QueryFilter } from "./models/query-filter.js";
import { QueryItemType } from "./models/query-item-type.js";
import { QueryStatus } from "./models/query-status.js";

function allParse<T>(values: string[], parse: (value: string) => T | undefined): T[] | undefined {
  const parsed: T[] = [];
  for (const value of values) {
    const result = parse(value.toLowerCase());
    if (result === undefined) return undefined;
    parsed.push(result);
  }
  return parsed;
}

function single(values: string[]): string | undefined {
  return values.length === 1 ? values[0]?.toLowerCase() : undefined;
}

export function parseFilter(
  key: string,
  values: string[],
  negated: boolean,
): QueryFilter | undefined {
  if (values.length === 0) return undefined;
  const lowerKey = key.toLowerCase();
  const flag = flagFilterKindFor(lowerKey, single(values));
  if (flag) return { kind: flag, negated };
  switch (lowerKey) {
    case "tag":
      return { kind: "tag", values, negated };
    case "project":
      return { kind: "project", values, negated };
    case "source":
      return { kind: "source", values, negated };
    case "import":
      return { kind: "import", values, negated };
    case "status": {
      const statuses = allParse(values, (v) => QueryStatus.safeParse(v).data);
      return statuses && { kind: "status", values: statuses, negated };
    }
    case "type": {
      const types = allParse(values, (v) => QueryItemType.safeParse(v).data);
      return types && { kind: "type", values: types, negated };
    }
    default:
      return undefined;
  }
}
