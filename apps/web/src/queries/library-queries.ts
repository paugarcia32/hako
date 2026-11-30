import type { FeedEntryView, ItemListQuery, TagListFilter, TagListSort } from "@hako/schemas";
import {
  infiniteQueryOptions,
  keepPreviousData,
  type QueryClient,
  queryOptions,
} from "@tanstack/react-query";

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
  queryFn: ({ signal }) => hako.tags.list({ sort: "name" }, signal),
});

export function tagListQuery(filter: TagListFilter, sort: TagListSort) {
  return queryOptions({
    queryKey: ["tags", "list", filter, sort],
    queryFn: ({ signal }) => hako.tags.list({ filter, sort }, signal),
  });
}

export const tagDuplicatesQuery = queryOptions({
  queryKey: ["tags", "duplicates"],
  queryFn: ({ signal }) => hako.tags.duplicates(signal),
});

export function similarTagsQuery(name: string) {
  return queryOptions({
    queryKey: ["tags", "similar", name],
    queryFn: ({ signal }) => hako.tags.similar(name, signal),
    enabled: name.length > 0,
    staleTime: 30_000,
  });
}

export const smartViewsQuery = queryOptions({
  queryKey: ["smart-views"],
  queryFn: ({ signal }) => hako.smartViews.list(signal),
});

export const smartViewCountsQuery = queryOptions({
  queryKey: ["smart-views", "counts"],
  queryFn: ({ signal }) => hako.smartViews.counts(signal),
});

export function projectQuery(id: string) {
  return queryOptions({
    queryKey: ["projects", id],
    queryFn: ({ signal }) => hako.projects.get(id, signal),
  });
}

export const settingsQuery = queryOptions({
  queryKey: ["settings"],
  queryFn: ({ signal }) => hako.settings.get(signal),
});

export const itemStatusCountsQuery = queryOptions({
  queryKey: ["items", "counts"],
  queryFn: ({ signal }) => hako.items.statusCounts(signal),
});

export const trashSummaryQuery = queryOptions({
  queryKey: ["trash", "summary"],
  queryFn: async ({ signal }) => (await hako.trash.list(undefined, signal)).itemCount,
});

export const trashQuery = infiniteQueryOptions({
  queryKey: ["trash", "list"],
  queryFn: ({ pageParam, signal }) => hako.trash.list(pageParam || undefined, signal),
  initialPageParam: "",
  getNextPageParam: (last) => last.nextCursor,
});

export function trashEntryItemsQuery(deletionId: string) {
  return queryOptions({
    queryKey: ["trash", "entry", deletionId],
    queryFn: ({ signal }) => hako.trash.items(deletionId, undefined, signal),
  });
}

export function trashedItemQuery(id: string) {
  return queryOptions({
    queryKey: ["trash", "item", id],
    queryFn: ({ signal }) => hako.trash.item(id, signal),
  });
}

export function itemQuery(id: string) {
  return queryOptions({
    queryKey: ["item", id],
    queryFn: ({ signal }) => hako.items.get(id, signal),
    refetchInterval: (query) =>
      query.state.data?.fetchStatus === "pending" ? pendingPollMs : false,
  });
}

// Under "item", so library invalidation refreshes it.
export function itemNotesQuery(itemId: string) {
  return queryOptions({
    queryKey: ["item", itemId, "notes"],
    queryFn: ({ signal }) => hako.items.notes.list(itemId, signal),
  });
}

export function relatedItemsQuery(itemId: string) {
  return queryOptions({
    queryKey: ["item", itemId, "related"],
    queryFn: ({ signal }) => hako.items.related(itemId, {}, signal),
  });
}

export function itemsQuery(filter: ItemListQuery, keepPrevious = false) {
  return infiniteQueryOptions({
    queryKey: ["items", filter],
    // An empty string stands for "first page" so the page param stays a plain string.
    queryFn: ({ pageParam, signal }) =>
      hako.items.list(pageParam ? { ...filter, cursor: pageParam } : filter, signal),
    initialPageParam: "",
    getNextPageParam: (last) => last.nextCursor,
    ...(keepPrevious && { placeholderData: keepPreviousData }),
    refetchInterval: (query) => {
      const pages = query.state.data?.pages ?? [];
      const pending = pages.some((page) => page.items.some((i) => i.fetchStatus === "pending"));
      return pending ? pendingPollMs : false;
    },
  });
}

const feedsPollMs = 60_000;

export const feedsQuery = queryOptions({
  queryKey: ["feeds"],
  queryFn: ({ signal }) => hako.feeds.list(signal),
  refetchInterval: feedsPollMs,
});

export function feedEntriesQuery(view: FeedEntryView, feedId?: string) {
  return infiniteQueryOptions({
    queryKey: ["feed-entries", view, feedId ?? "all"],
    queryFn: ({ pageParam, signal }) =>
      hako.feedEntries.list(
        { view, ...(feedId && { feedId }), ...(pageParam && { cursor: pageParam }) },
        signal,
      ),
    initialPageParam: "",
    getNextPageParam: (last) => last.nextCursor,
  });
}

export function invalidateLibrary(queryClient: QueryClient) {
  return Promise.all(
    // "smart-views" covers the counts and the views, whose queries a rename may rewrite.
    // "jobs": refetching, trashing or dismissing changes the background activity too.
    [
      "items",
      "item",
      "projects",
      "tags",
      "smart-views",
      "trash",
      "feeds",
      "feed-entries",
      "jobs",
      "imports",
    ].map((key) => queryClient.invalidateQueries({ queryKey: [key] })),
  );
}
