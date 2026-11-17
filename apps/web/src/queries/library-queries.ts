import type { ItemListQuery } from "@hako/schemas";
import { infiniteQueryOptions, type QueryClient, queryOptions } from "@tanstack/react-query";

const pendingPollMs = 3000;

import { fetchHealth } from "../api/health.js";
import { getItem, listItems } from "../api/items.js";
import { listProjects } from "../api/projects.js";
import { listTags } from "../api/tags.js";

export const healthQuery = queryOptions({
  queryKey: ["health"],
  queryFn: ({ signal }) => fetchHealth(signal),
  staleTime: Number.POSITIVE_INFINITY,
});

export const projectsQuery = queryOptions({
  queryKey: ["projects"],
  queryFn: ({ signal }) => listProjects(signal),
});

export const tagsQuery = queryOptions({
  queryKey: ["tags"],
  queryFn: ({ signal }) => listTags(signal),
});

export function itemQuery(id: string) {
  return queryOptions({
    queryKey: ["item", id],
    queryFn: ({ signal }) => getItem(id, signal),
    refetchInterval: (query) =>
      query.state.data?.fetchStatus === "pending" ? pendingPollMs : false,
  });
}

export function itemsQuery(filter: ItemListQuery) {
  return infiniteQueryOptions({
    queryKey: ["items", filter],
    // An empty string stands for "first page" so the page param stays a plain string.
    queryFn: ({ pageParam, signal }) =>
      listItems(pageParam ? { ...filter, cursor: pageParam } : filter, signal),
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
    ["items", "item", "projects", "tags"].map((key) =>
      queryClient.invalidateQueries({ queryKey: [key] }),
    ),
  );
}
