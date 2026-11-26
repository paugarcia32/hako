import { AgentFeedPeriod, defaultAgentFeedPeriod } from "@hako/schemas";
import { Button, EmptyState, Select, Skeleton } from "@hako/ui";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { agentFeedPeriodOptions } from "../../lib/agent-feed-period-labels.js";
import { errorMessage } from "../../lib/error-message.js";
import { groupAgentFeed } from "../../lib/group-agent-feed.js";
import { agentFeedQuery, agentsQuery } from "../../queries/agent-queries.js";
import { apiKeysQuery } from "../../queries/api-key-queries.js";
import { AgentSessionCard } from "../agents/agent-session-card.js";
import { SessionGapSetting } from "./session-gap-setting.js";
import { SettingsGroup } from "./settings-group.js";

const allAgents = "all";

export function AgentActivityContent() {
  const search = useSearch({ from: "/settings/agent-activity" });
  const navigate = useNavigate({ from: "/settings/agent-activity" });
  const period = search.period ?? defaultAgentFeedPeriod;
  const agents = useQuery(agentsQuery);
  const keys = useQuery(apiKeysQuery);
  const feed = useInfiniteQuery(agentFeedQuery(search.agent, period));
  const levels = new Map(keys.data?.map((key) => [key.id, key.level]));
  const days = groupAgentFeed(feed.data?.pages.flatMap((page) => page.operations) ?? []);
  const agentOptions = [
    { value: allAgents, label: "All agents" },
    ...(agents.data?.agents.map((agent) => ({ value: agent.id, label: agent.name })) ?? []),
  ];
  const noKeys = agents.data?.agents.length === 0;

  function filter(next: { agent?: string; period?: AgentFeedPeriod }) {
    void navigate({ search: { ...search, ...next }, replace: true });
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Select
          aria-label="Agent"
          size="md"
          icon="agent"
          iconClassName="text-agent"
          value={search.agent ?? allAgents}
          options={agentOptions}
          onValueChange={(value) => filter({ agent: value === allAgents ? undefined : value })}
        />
        <Select
          aria-label="Period"
          value={period}
          options={agentFeedPeriodOptions}
          onValueChange={(value) => {
            const parsed = AgentFeedPeriod.safeParse(value);
            if (parsed.success) filter({ period: parsed.data });
          }}
        />
        {/* TODO(agent-reads): a Changes / Everything toggle once reads and searches are recorded. */}
      </div>

      {feed.isPending && <Skeleton variant="row" count={4} />}
      {feed.isError && (
        <p role="alert" className="text-danger text-sm">
          {errorMessage(feed.error)}
        </p>
      )}
      {feed.isSuccess && days.length === 0 && (
        <EmptyState
          icon="agent"
          title="No agent activity in this period"
          description={
            noKeys ? (
              <>
                Create an{" "}
                <Link to="/settings/api-keys" className="text-primary">
                  API key
                </Link>{" "}
                and point an agent at it.
              </>
            ) : (
              "Try a longer period, or another agent."
            )
          }
        />
      )}
      {days.map((day) => (
        <section key={day.label} className="flex flex-col gap-3">
          <h2 className="text-tertiary text-xs-medium">{day.label}</h2>
          {day.sessions.map((entry) => (
            <AgentSessionCard
              key={entry.session.id}
              entry={entry}
              {...(levels.has(entry.agent.id) && { level: levels.get(entry.agent.id) })}
            />
          ))}
        </section>
      ))}
      {feed.hasNextPage && (
        <Button
          variant="ghost"
          className="w-fit"
          loading={feed.isFetchingNextPage}
          onClick={() => void feed.fetchNextPage()}
        >
          Load more
        </Button>
      )}

      <SettingsGroup title="Sessions">
        <SessionGapSetting />
      </SettingsGroup>
    </>
  );
}
