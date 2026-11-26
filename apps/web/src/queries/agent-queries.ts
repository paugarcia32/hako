import type { AgentFeedPeriod } from "@hako/schemas";
import { infiniteQueryOptions, type QueryClient, queryOptions } from "@tanstack/react-query";
import { hako } from "../lib/hako-client.js";

export const agentsQuery = queryOptions({
  queryKey: ["agents", "list"],
  queryFn: ({ signal }) => hako.agents.list(signal),
  refetchOnWindowFocus: true,
});

export function agentFeedQuery(agent: string | undefined, since: AgentFeedPeriod) {
  return infiniteQueryOptions({
    queryKey: ["agents", "feed", agent ?? "all", since],
    queryFn: ({ pageParam, signal }) =>
      hako.agents.activity({ agent, since, cursor: pageParam || undefined }, signal),
    initialPageParam: "",
    getNextPageParam: (last) => last.nextCursor,
    refetchOnWindowFocus: true,
  });
}

export function operationDetailQuery(operationId: string) {
  return queryOptions({
    queryKey: ["agents", "operation", operationId],
    queryFn: ({ signal }) => hako.operations.get(operationId, signal),
    refetchOnWindowFocus: true,
  });
}

export function invalidateAgents(queryClient: QueryClient) {
  return queryClient.invalidateQueries({ queryKey: ["agents"] });
}
