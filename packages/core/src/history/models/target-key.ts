import type { TargetRef } from "@hako/schemas";

export type TargetKey = { kind: TargetRef["kind"]; id: string; fallbackName: string | undefined };
