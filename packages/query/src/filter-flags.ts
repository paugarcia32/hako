import type { FlagFilterKind } from "./models/flag-filter-kind.js";

// Filters written as a fixed `key:value` term, with no values of their own.
export const flagFilters = {
  failed: { key: "is", value: "failed" },
  limited: { key: "is", value: "limited" },
  noProject: { key: "no", value: "project" },
  untagged: { key: "is", value: "untagged" },
} as const satisfies Record<FlagFilterKind, { key: string; value: string }>;

export const flagFilterKinds = Object.keys(flagFilters) as FlagFilterKind[];

export function isFlagFilterKind(kind: string): kind is FlagFilterKind {
  return Object.hasOwn(flagFilters, kind);
}

export function flagFilterKindFor(
  key: string,
  value: string | undefined,
): FlagFilterKind | undefined {
  return flagFilterKinds.find(
    (kind) => flagFilters[kind].key === key && flagFilters[kind].value === value,
  );
}
