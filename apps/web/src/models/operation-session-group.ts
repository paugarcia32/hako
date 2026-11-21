import type { AgentOperation, AgentSession } from "@hako/schemas";

export type OperationSessionGroup = { session: AgentSession; operations: AgentOperation[] };
