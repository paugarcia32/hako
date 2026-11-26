import type { AgentOperationRecord } from "@hako/db";
import type { OperationKind, TargetRef } from "@hako/schemas";

export type AgentOperationView = AgentOperationRecord & {
  kind: OperationKind;
  targets: TargetRef[];
  targetCount: number;
};
