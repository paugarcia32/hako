import type { QueryItemType } from "./query-item-type.js";
import type { QueryStatus } from "./query-status.js";

export type QueryFilter = { negated: boolean } & (
  | { kind: "tag"; values: string[] }
  | { kind: "project"; values: string[] }
  | { kind: "source"; values: string[] }
  | { kind: "import"; values: string[] }
  | { kind: "status"; values: QueryStatus[] }
  | { kind: "type"; values: QueryItemType[] }
  | { kind: "noProject" }
  | { kind: "untagged" }
  | { kind: "failed" }
  | { kind: "limited" }
);
