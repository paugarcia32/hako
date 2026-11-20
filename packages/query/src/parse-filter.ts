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
  switch (key.toLowerCase()) {
    case "tag":
      return { kind: "tag", values, negated };
    case "project":
      return { kind: "project", values, negated };
    case "source":
      return { kind: "source", values, negated };
    case "status": {
      const statuses = allParse(values, (v) => QueryStatus.safeParse(v).data);
      return statuses && { kind: "status", values: statuses, negated };
    }
    case "type": {
      const types = allParse(values, (v) => QueryItemType.safeParse(v).data);
      return types && { kind: "type", values: types, negated };
    }
    case "no":
      return single(values) === "project" ? { kind: "noProject", negated } : undefined;
    case "is": {
      const flag = single(values);
      if (flag === "untagged") return { kind: "untagged", negated };
      if (flag === "failed") return { kind: "failed", negated };
      if (flag === "limited") return { kind: "limited", negated };
      return undefined;
    }
    default:
      return undefined;
  }
}
