import type { ItemStatus } from "./item-status.js";
import type { ItemType } from "./item-type.js";
import type { SourceMatch } from "./source-match.js";

export type ItemFilter = { negated: boolean } & (
  | { kind: "tag"; tagIds: string[] }
  | { kind: "project"; projectIds: string[] }
  | { kind: "noProject" }
  | { kind: "status"; statuses: ItemStatus[] }
  | { kind: "type"; types: ItemType[] }
  | { kind: "source"; sources: SourceMatch[] }
  | { kind: "import"; importIds: string[] }
  | { kind: "untagged" }
  | { kind: "failed" }
  | { kind: "limited" }
);
