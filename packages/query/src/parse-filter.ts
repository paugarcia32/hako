import type { QueryFilter } from "./models/query-filter.js";
import { QueryItemType } from "./models/query-item-type.js";
import { QueryStatus } from "./models/query-status.js";

export function parseFilter(key: string, value: string, negated: boolean): QueryFilter | undefined {
  const lower = value.toLowerCase();
  switch (key.toLowerCase()) {
    case "tag":
      return { kind: "tag", name: value, negated };
    case "project":
      return { kind: "project", name: value, negated };
    case "no":
      return lower === "project" ? { kind: "noProject", negated } : undefined;
    case "status": {
      const status = QueryStatus.safeParse(lower);
      return status.success ? { kind: "status", status: status.data, negated } : undefined;
    }
    case "type": {
      const type = QueryItemType.safeParse(lower);
      return type.success ? { kind: "type", type: type.data, negated } : undefined;
    }
    case "is":
      if (lower === "untagged") return { kind: "untagged", negated };
      if (lower === "failed") return { kind: "failed", negated };
      return undefined;
    default:
      return undefined;
  }
}
