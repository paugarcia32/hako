import type { TargetRef } from "@hako/schemas";

// A target named by an activity row, before it is looked up.
export type TargetKey = { kind: TargetRef["kind"]; id: string; fallbackName: string | undefined };
