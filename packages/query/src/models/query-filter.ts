import type { QueryItemType } from "./query-item-type.js";
import type { QueryStatus } from "./query-status.js";

export type QueryFilter = { negated: boolean } & (
  | { kind: "tag"; name: string }
  | { kind: "project"; name: string }
  | { kind: "noProject" }
  | { kind: "status"; status: QueryStatus }
  | { kind: "type"; type: QueryItemType }
  | { kind: "untagged" }
  | { kind: "failed" }
);
