import type { ItemListQuery } from "@hako/schemas";
import { infiniteQueryOptions, type QueryClient, queryOptions } from "@tanstack/react-query";

const pendingPollMs = 3000;

import { hako } from "../lib/hako-client.js";

export const healthQuery = queryOptions({
  queryKey: ["health"],
  queryFn: ({ signal }) => hako.health(signal),
  staleTime: Number.POSITIVE_INFINITY,
});

export const projectsQuery = queryOptions({
  queryKey: ["projects"],
  queryFn: ({ signal }) => hako.projects.list(signal),
});

export const tagsQuery = queryOptions({
  queryKey: ["tags"],
  queryFn: ({ signal }) => hako.tags.list(signal),
});

export const smartViewsQuery = queryOptions({
  queryKey: ["smart-views"],
  queryFn: ({ signal }) => hako.smartViews.list(signal),
});

export const smartViewCountsQuery = queryOptions({
  queryKey: ["smart-views", "counts"],
  queryFn: ({ signal }) => hako.smartViews.counts(signal),
});

export function itemQuery(id: string) {
  return queryOptions({
    queryKey: ["item", id],
    queryFn: ({ signal }) => hako.items.get(id, signal),
    refetchInterval: (query) =>
      query.state.data?.fetchStatus === "pending" ? pendingPollMs : false,
  });
}

export function itemsQuery(filter: ItemListQuery) {
  return infiniteQueryOptions({
    queryKey: ["items", filter],
    // An empty string stands for "first page" so the page param stays a plain string.
    queryFn: ({ pageParam, signal }) =>
      hako.items.list(pageParam ? { ...filter, cursor: pageParam } : filter, signal),
    initialPageParam: "",
    getNextPageParam: (last) => last.nextCursor,
    refetchInterval: (query) => {
      const pages = query.state.data?.pages ?? [];
      const pending = pages.some((page) => page.items.some((i) => i.fetchStatus === "pending"));
      return pending ? pendingPollMs : false;
    },
  });
}

export function invalidateLibrary(queryClient: QueryClient) {
  return Promise.all(
    // "smart-views" covers the counts and the views, whose queries a rename may rewrite.
    ["items", "item", "projects", "tags", "smart-views"].map((key) =>
      queryClient.invalidateQueries({ queryKey: [key] }),
    ),
  );
}
