import type { AccessLevel } from "@hako/schemas";
import { Icon } from "@hako/ui";
import { levelNames } from "../../lib/access-level-labels.js";
import { sessionMeta } from "../../lib/agent-labels.js";
import type { AgentFeedSession } from "../../models/agent-feed-session.js";
import { AgentActivityRow } from "./agent-activity-row.js";
import { UndoSessionButton } from "./undo-session-button.js";

type Props = { entry: AgentFeedSession; level?: AccessLevel };

export function AgentSessionCard({ entry, level }: Props) {
  const { session, agent, operations } = entry;

  return (
    <article className="overflow-hidden rounded-lg border">
      <header className="flex flex-wrap items-center justify-between gap-2 py-3 pr-3 pl-4">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <span className="inline-flex items-center gap-1 text-agent text-sm-medium">
            <Icon name="agent" size="nav" />
            {agent.name}
          </span>
          <span className="text-tertiary text-xs">
            {sessionMeta(session, agent.name, level && levelNames[level])}
          </span>
        </div>
        <UndoSessionButton
          keyId={agent.id}
          sessionId={session.id}
          agentName={agent.name}
          size={session.size}
          disabled={operations.every((operation) => operation.undoneAt !== undefined)}
        />
      </header>
      <ul>
        {operations.map((operation) => (
          <AgentActivityRow key={operation.id} operation={operation} />
        ))}
      </ul>
    </article>
  );
}
