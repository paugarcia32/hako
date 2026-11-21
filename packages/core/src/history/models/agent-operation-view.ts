import type { AgentOperationRecord } from "@hako/db";
import type { TargetRef } from "@hako/schemas";

export type AgentOperationView = AgentOperationRecord & {
  targets: TargetRef[];
  targetCount: number;
};
