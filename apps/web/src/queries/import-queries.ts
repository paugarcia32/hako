import type { ImportEntryOutcome } from "@hako/schemas";
import { infiniteQueryOptions, queryOptions } from "@tanstack/react-query";
import { hako } from "../lib/hako-client.js";
import { importListPollInterval, importPollInterval } from "../lib/import-poll.js";

const entryPageSize = 50;

export function importQuery(id: string | undefined) {
  return queryOptions({
    queryKey: ["imports", "detail", id],
    queryFn: ({ signal }) => hako.imports.get(id ?? "", signal),
    enabled: id !== undefined,
    refetchInterval: (query) => importPollInterval(query.state.data),
  });
}

export const importsQuery = queryOptions({
  queryKey: ["imports", "list"],
  queryFn: ({ signal }) => hako.imports.list(signal),
  refetchInterval: (query) => importListPollInterval(query.state.data?.imports),
});

export function importEntriesQuery(
  id: string,
  outcome: ImportEntryOutcome,
  refetchInterval: number | false,
) {
  return infiniteQueryOptions({
    queryKey: ["imports", "entries", id, outcome],
    queryFn: ({ pageParam, signal }) =>
      hako.imports.entries(
        id,
        { outcome, limit: entryPageSize, ...(pageParam && { cursor: pageParam }) },
        signal,
      ),
    initialPageParam: "",
    getNextPageParam: (last) => last.nextCursor,
    refetchInterval,
  });
}
