import { infiniteQueryOptions, type QueryClient, queryOptions } from "@tanstack/react-query";
import { hako } from "../lib/hako-client.js";

export const agentsQuery = queryOptions({
  queryKey: ["agents", "list"],
  queryFn: ({ signal }) => hako.agents.list(signal),
  refetchOnWindowFocus: true,
});

export const agentKeysQuery = queryOptions({
  queryKey: ["agents", "keys"],
  queryFn: ({ signal }) => hako.apiKeys.list(signal),
  refetchOnWindowFocus: true,
});

export function agentOperationsQuery(keyId: string) {
  return infiniteQueryOptions({
    queryKey: ["agents", "operations", keyId],
    queryFn: ({ pageParam, signal }) =>
      hako.agents.operations(keyId, pageParam || undefined, signal),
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
