import type { ItemListQuery } from "@hako/schemas";
import { Button, EmptyState, type EmptyStateTone, Skeleton } from "@hako/ui";
import { useInfiniteQuery } from "@tanstack/react-query";
import { errorMessage } from "../lib/error-message.js";
import { itemsQuery } from "../queries/library-queries.js";
import { ItemRow } from "./item-row.js";

type Props = {
  filter: ItemListQuery;
  emptyTitle: string;
  emptyDescription?: string;
  emptyTone?: EmptyStateTone;
  searchQuery?: string;
};

export function ItemList({ filter, emptyTitle, emptyDescription, emptyTone, searchQuery }: Props) {
  const query = useInfiniteQuery(itemsQuery(filter));
  const items = query.data?.pages.flatMap((page) => page.items) ?? [];

  if (query.isPending) return <Skeleton variant="row" count={8} />;
  if (query.isError) {
    return (
      <EmptyState
        icon="alert"
        title="Couldn't load items"
        description={errorMessage(query.error)}
      />
    );
  }
  if (items.length === 0) {
    return (
      <EmptyState
        title={emptyTitle}
        {...(emptyDescription && { description: emptyDescription })}
        {...(emptyTone && { tone: emptyTone })}
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <ul className="-mx-3 flex flex-col gap-px">
        {items.map((item) => (
          <ItemRow
            key={item.id}
            item={item}
            showStatus={filter.status === undefined}
            searchQuery={searchQuery}
          />
        ))}
      </ul>
      {query.hasNextPage && (
        <div>
          <Button loading={query.isFetchingNextPage} onClick={() => void query.fetchNextPage()}>
            Load more
          </Button>
        </div>
      )}
    </div>
  );
}
