import type { TargetRef } from "@hako/schemas";

// The target as it is now; `fallbackName` names it once it is gone.
export type TargetResolver = (
  type: TargetRef["type"],
  id: string,
  fallbackName?: string,
) => TargetRef;
