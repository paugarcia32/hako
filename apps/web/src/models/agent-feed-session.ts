import type { AgentFeedOperation, AgentSession } from "@hako/schemas";

export type AgentFeedSession = {
  session: AgentSession;
  agent: AgentFeedOperation["agent"];
  operations: AgentFeedOperation[];
};
