import type { ItemStatus } from "./item-status.js";
import type { ItemType } from "./item-type.js";

export type ItemFilter = { negated: boolean } & (
  | { kind: "tag"; tagId: string }
  | { kind: "project"; projectId: string }
  | { kind: "noProject" }
  | { kind: "status"; status: ItemStatus }
  | { kind: "type"; type: ItemType }
  | { kind: "untagged" }
  | { kind: "failed" }
);
