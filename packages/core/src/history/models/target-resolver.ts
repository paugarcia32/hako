import type { TargetRef } from "@hako/schemas";

// The target as it is now; `fallbackName` names it once it is gone.
export type TargetResolver = (
  kind: TargetRef["kind"],
  id: string,
  fallbackName?: string,
) => TargetRef;
