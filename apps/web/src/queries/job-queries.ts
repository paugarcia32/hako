import type { JobListStatus } from "@hako/schemas";
import { infiniteQueryOptions, queryOptions } from "@tanstack/react-query";
import { hako } from "../lib/hako-client.js";

const busySummaryPollMs = 5000;
const idleSummaryPollMs = 30_000;
const listPollMs = 2000;

export const jobsSummaryQuery = queryOptions({
  queryKey: ["jobs", "summary"],
  queryFn: ({ signal }) => hako.jobs.summary(signal),
  refetchInterval: (query) => {
    const summary = query.state.data;
    const active = summary ? summary.running + summary.queued + summary.retrying : 0;
    return active > 0 ? busySummaryPollMs : idleSummaryPollMs;
  },
  refetchOnWindowFocus: true,
});

// Polled only while something that shows it (the panel, the jobs page) is mounted.
export function jobListQuery(status: JobListStatus, type?: string) {
  return queryOptions({
    queryKey: ["jobs", "list", status, type ?? "all"],
    queryFn: ({ signal }) => hako.jobs.list({ status, ...(type && { type }) }, signal),
    refetchInterval: listPollMs,
  });
}

export function jobPagesQuery(status: JobListStatus, type?: string) {
  return infiniteQueryOptions({
    queryKey: ["jobs", "pages", status, type ?? "all"],
    queryFn: ({ pageParam, signal }) =>
      hako.jobs.list(
        { status, ...(type && { type }), ...(pageParam && { cursor: pageParam }) },
        signal,
      ),
    initialPageParam: "",
    getNextPageParam: (last) => last.nextCursor,
    refetchInterval: listPollMs,
  });
}

export function itemActiveJobQuery(itemId: string, enabled: boolean) {
  return queryOptions({
    queryKey: ["jobs", "item", itemId],
    queryFn: ({ signal }) => hako.jobs.list({ status: "active", itemId }, signal),
    refetchInterval: listPollMs,
    enabled,
  });
}
