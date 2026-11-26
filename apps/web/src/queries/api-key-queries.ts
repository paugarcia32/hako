import { type QueryClient, queryOptions } from "@tanstack/react-query";
import { hako } from "../lib/hako-client.js";

export const apiKeysQuery = queryOptions({
  queryKey: ["api-keys"],
  queryFn: ({ signal }) => hako.apiKeys.list(signal),
  refetchOnWindowFocus: true,
});

export function invalidateApiKeys(queryClient: QueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: apiKeysQuery.queryKey }),
    queryClient.invalidateQueries({ queryKey: ["agents"] }),
  ]);
}
