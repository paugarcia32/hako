import type { OperationChange, TargetRef } from "@hako/schemas";

// Changes to one target, under one heading; reorders have no target.
export type TargetChangeGroup = { key: string; target?: TargetRef; changes: OperationChange[] };
