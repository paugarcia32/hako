import { maxItemPageSize } from "@hako/schemas";
import { useToast } from "@hako/ui";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { errorMessage } from "../lib/error-message.js";
import { fetchingAgainMessage } from "../lib/fetching-again-message.js";
import { hako } from "../lib/hako-client.js";
import { useLibraryMutation } from "./use-library-mutation.js";

const limitedQuery = "is:limited";

const hasLimitedQuery = queryOptions({
  queryKey: ["items", "has-limited"],
  queryFn: async ({ signal }) =>
    (await hako.items.list({ q: limitedQuery, limit: 1 }, signal)).items.length > 0,
});

async function limitedIds(): Promise<string[]> {
  const ids: string[] = [];
  let cursor: string | undefined;
  do {
    const page = await hako.items.list({
      q: limitedQuery,
      limit: maxItemPageSize,
      ...(cursor && { cursor }),
    });
    ids.push(...page.items.map((item) => item.id));
    cursor = page.nextCursor;
  } while (cursor);
  return ids;
}

// "Retry all limited": every item that only kept the link is fetched again.
export function useRetryLimited() {
  const toast = useToast();
  const hasLimited = useQuery(hasLimitedQuery);
  const refetch = useLibraryMutation(async (_: undefined, mutation) => {
    const ids = await limitedIds();
    return ids.length > 0 ? hako.items.refetchMany(ids, mutation) : { refetched: [], ignored: [] };
  });

  return {
    visible: hasLimited.data === true,
    pending: refetch.isPending,
    run() {
      refetch.mutate(undefined, {
        onSuccess: ({ refetched }) =>
          toast.show({ message: fetchingAgainMessage(refetched.length) }),
        onError: (err) => toast.show({ message: errorMessage(err), tone: "danger" }),
      });
    },
  };
}
