import { z } from "zod";
import { AgentSession } from "./agent-session.js";
import { OperationKind } from "./operation-kind.js";
import { TargetRef } from "./target-ref.js";

export const AgentOperation = z.object({
  id: z.string(),
  label: z.string(),
  kind: OperationKind,
  createdAt: z.iso.datetime(),
  undoneAt: z.iso.datetime().optional(),
  session: AgentSession,
  // The first few things it changed; `targetCount` counts them all.
  targets: z.array(TargetRef),
  targetCount: z.number().int().nonnegative(),
});
export type AgentOperation = z.infer<typeof AgentOperation>;
