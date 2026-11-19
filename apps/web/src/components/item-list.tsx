import type { ItemListQuery, ItemSummary, SmartViewLayout } from "@hako/schemas";
import { Button, EmptyState, type EmptyStateTone, Icon, Skeleton } from "@hako/ui";
import { useInfiniteQuery } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";
import { errorMessage } from "../lib/error-message.js";
import { groupItems } from "../lib/group-items.js";
import { itemsQuery } from "../queries/library-queries.js";
import { ItemCard } from "./item-card.js";
import { ItemRow } from "./item-row.js";

type Props = {
  filter: ItemListQuery;
  emptyTitle: string;
  emptyDescription?: string;
  emptyTone?: EmptyStateTone;
  searchQuery?: string;
  layout?: SmartViewLayout;
};

export function ItemList({
  filter,
  emptyTitle,
  emptyDescription,
  emptyTone,
  searchQuery,
  layout = "list",
}: Props) {
  const query = useInfiniteQuery(itemsQuery(filter));
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(new Set());
  const items = query.data?.pages.flatMap((page) => page.items) ?? [];
  const totals = query.data?.pages[0]?.groups;

  if (query.isPending) return <Skeleton variant={layout === "board" ? "card" : "row"} count={8} />;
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

  function render(list: ItemSummary[]): ReactNode {
    if (layout === "board") {
      return (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </ul>
      );
    }
    return (
      <ul className="-mx-3 flex flex-col gap-px">
        {list.map((item) => (
          <ItemRow
            key={item.id}
            item={item}
            showStatus={filter.status === undefined && filter.groupBy !== "status"}
            searchQuery={searchQuery}
          />
        ))}
      </ul>
    );
  }

  function toggle(key: string) {
    const next = new Set(collapsed);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setCollapsed(next);
  }

  const grouped = filter.groupBy && filter.groupBy !== "none";

  return (
    <div className="flex flex-col gap-4">
      {grouped
        ? groupItems(items, totals).map((group) => {
            const open = !collapsed.has(group.key);
            return (
              <section key={group.key} aria-label={group.label} className="flex flex-col gap-2">
                <h2>
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => toggle(group.key)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm text-secondary text-xs-medium hover:text-primary"
                  >
                    <Icon name={open ? "chevronDown" : "chevronRight"} size="nav" />
                    {group.label}
                    <span className="text-tertiary text-xs tabular-nums">{group.count}</span>
                  </button>
                </h2>
                {open && render(group.items)}
              </section>
            );
          })
        : render(items)}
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
