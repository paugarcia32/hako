import type { OperationChange, TargetRef } from "@hako/schemas";

export type TargetChangeGroup = { key: string; target?: TargetRef; changes: OperationChange[] };
