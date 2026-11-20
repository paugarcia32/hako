import { QueryItemType, QueryStatus } from "@hako/query";
import type { FilterKindOption } from "../models/filter-kind-option.js";

export const filterKinds: FilterKindOption[] = [
  { kind: "tag", label: "Tag", input: "names" },
  { kind: "project", label: "Project", input: "names" },
  { kind: "status", label: "Status", input: "choices", choices: QueryStatus.options },
  { kind: "type", label: "Type", input: "choices", choices: QueryItemType.options },
  { kind: "source", label: "Saved by", input: "names" },
  { kind: "untagged", label: "Untagged", input: "flag" },
  { kind: "noProject", label: "No project", input: "flag" },
  { kind: "failed", label: "Failed to fetch", input: "flag" },
  { kind: "limited", label: "Only the link", input: "flag" },
];

export function filterKind(kind: string): FilterKindOption {
  return filterKinds.find((k) => k.kind === kind) ?? { kind: "tag", label: kind, input: "names" };
}
