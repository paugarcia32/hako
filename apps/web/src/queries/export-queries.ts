import { queryOptions } from "@tanstack/react-query";
import { exportPollInterval, exportsPollInterval } from "../lib/export-poll.js";
import { hako } from "../lib/hako-client.js";

export function exportQuery(id: string | undefined) {
  return queryOptions({
    queryKey: ["exports", "detail", id],
    queryFn: ({ signal }) => hako.exports.get(id ?? "", signal),
    enabled: id !== undefined,
    refetchInterval: (query) => exportPollInterval(query.state.data),
  });
}

export const exportsQuery = queryOptions({
  queryKey: ["exports", "list"],
  queryFn: ({ signal }) => hako.exports.list(signal),
  refetchInterval: (query) => exportsPollInterval(query.state.data?.exports),
});
