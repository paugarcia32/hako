import type { TargetRef } from "@hako/schemas";

export type TargetResolver = (
  kind: TargetRef["kind"],
  id: string,
  fallbackName?: string,
) => TargetRef;

export type PrefetchingTargetResolver = TargetResolver & { prefetchItems(ids: string[]): void };
