import type { TargetRef } from "@hako/schemas";

// The target as it is now; `fallbackName` names it once it is gone.
export type TargetResolver = (
  kind: TargetRef["kind"],
  id: string,
  fallbackName?: string,
) => TargetRef;

// Names the items among `ids` with two queries, so resolving them later costs nothing.
export type PrefetchingTargetResolver = TargetResolver & { prefetchItems(ids: string[]): void };
