import { z } from "zod";
import { AgentOperation } from "./agent-operation.js";
import { AgentSummary } from "./agent-summary.js";
import { OperationChange } from "./operation-change.js";

export const undoBlockedReasons = ["already_undone", "not_undoable"] as const;

export const OperationDetail = z.object({
  agent: AgentSummary,
  operation: AgentOperation,
  changes: z.array(OperationChange),
  // The agent's previous and next operations, across sessions.
  olderId: z.string().optional(),
  newerId: z.string().optional(),
  // Conflicts are only known when undoing.
  canUndo: z.boolean(),
  undoBlockedReason: z.enum(undoBlockedReasons).optional(),
});
export type OperationDetail = z.infer<typeof OperationDetail>;
