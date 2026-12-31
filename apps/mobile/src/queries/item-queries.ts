import type { ItemListQuery, ItemSummary } from "@hako/schemas";
import type { HakoClient } from "@hako/sdk";
import {
  infiniteQueryOptions,
  type QueryClient,
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import type { ItemUpdate } from "../models/item-update.js";
import { useHako } from "../session/session-context.js";

const pageSize = 30;

export function itemListQuery(hako: HakoClient, query: ItemListQuery) {
  return infiniteQueryOptions({
    queryKey: ["items", "list", query],
    queryFn: ({ pageParam, signal }) =>
      hako.items.list(
        { ...query, limit: pageSize, ...(pageParam && { cursor: pageParam }) },
        signal,
      ),
    initialPageParam: "",
    getNextPageParam: (page) => page.nextCursor,
  });
}

export function itemQuery(hako: HakoClient, id: string) {
  return queryOptions({
    queryKey: ["items", "detail", id],
    queryFn: ({ signal }) => hako.items.get(id, signal),
  });
}

export function statusCountsQuery(hako: HakoClient) {
  return queryOptions({
    queryKey: ["items", "counts"],
    queryFn: ({ signal }) => hako.items.statusCounts(signal),
  });
}

export function invalidateItems(queryClient: QueryClient) {
  return queryClient.invalidateQueries({ queryKey: ["items"] });
}

export function useUpdateItem() {
  const hako = useHako();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: ItemUpdate): Promise<ItemSummary> => hako.items.update(id, input),
    onSettled: () => invalidateItems(queryClient),
  });
}
