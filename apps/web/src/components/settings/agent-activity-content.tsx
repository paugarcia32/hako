import { EmptyState, OriginMarker, SettingsRow, Skeleton } from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { levelDescriptions } from "../../lib/access-level-labels.js";
import { agentActivityLabel } from "../../lib/agent-labels.js";
import { errorMessage } from "../../lib/error-message.js";
import { agentsQuery } from "../../queries/agent-queries.js";
import { apiKeysQuery } from "../../queries/api-key-queries.js";
import { SessionGapSetting } from "./session-gap-setting.js";

const agentBadgeClass = "rounded-sm border px-1.5 text-secondary text-xs";

export function AgentActivityContent() {
  const agents = useQuery(agentsQuery);
  const keys = useQuery(apiKeysQuery);
  const levels = new Map(keys.data?.map((key) => [key.id, key.level]));
  const now = new Date();

  return (
    <div className="flex flex-col">
      {agents.isPending && <Skeleton variant="row" count={2} />}
      {agents.isError && (
        <p role="alert" className="text-danger text-sm">
          {errorMessage(agents.error)}
        </p>
      )}
      {agents.data?.agents.length === 0 && (
        <EmptyState
          icon="agent"
          title="No agent has changed anything yet"
          description={
            <>
              Create an{" "}
              <Link to="/settings/api-keys" className="text-primary">
                API key
              </Link>{" "}
              and point an agent at it.
            </>
          }
        />
      )}
      {agents.data?.agents.map((agent) => {
        const level = levels.get(agent.id);
        return (
          <SettingsRow
            key={agent.id}
            label={
              <span className="flex items-center gap-2">
                <Link
                  to="/settings/agents/$keyId"
                  params={{ keyId: agent.id }}
                  className="text-primary no-underline hover:underline"
                >
                  {agent.name}
                </Link>
                <OriginMarker origin="agent" agent={agent.name} compact />
              </span>
            }
            description={agentActivityLabel(agent, now)}
          >
            {agent.deleted && <span className={agentBadgeClass}>Deleted</span>}
            {!agent.deleted && level && (
              <span className={agentBadgeClass}>{levelDescriptions[level]}</span>
            )}
          </SettingsRow>
        );
      })}
      <SessionGapSetting />
    </div>
  );
}
