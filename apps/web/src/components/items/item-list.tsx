import type { ItemListQuery, ItemSummary, SmartViewLayout } from "@hako/schemas";
import {
  Button,
  EmptyState,
  type EmptyStateTone,
  HoverHighlight,
  Icon,
  RollingNumber,
  Skeleton,
  useFoldingItems,
  useHoverHighlight,
  useToast,
} from "@hako/ui";
import { useInfiniteQuery } from "@tanstack/react-query";
import { type ReactNode, useRef, useState } from "react";
import { errorMessage } from "../../lib/error-message.js";
import { fetchingAgainMessage } from "../../lib/fetching-again-message.js";
import { groupByDay } from "../../lib/group-by-day.js";
import { groupItems } from "../../lib/group-items.js";
import { hako } from "../../lib/hako-client.js";
import { useItemPanel } from "../../lib/use-item-panel.js";
import { useMediaQuery } from "../../lib/use-media-query.js";
import { itemsQuery } from "../../queries/library-queries.js";
import { useLibraryMutation } from "../../queries/use-library-mutation.js";
import { ItemCard } from "./item-card.js";
import { ItemPanel } from "./item-panel.js";
import { ItemRow } from "./item-row.js";

type Props = {
  filter: ItemListQuery;
  emptyTitle: string;
  emptyDescription?: string;
  emptyTone?: EmptyStateTone;
  searchQuery?: string;
  layout?: SmartViewLayout;
};

type BodyProps = Props & {
  openId?: string | undefined;
  onOpen(id: string): void;
};

const skeletonCards = ["a", "b", "c", "d", "e", "f"];

function RowList({ children }: { children: ReactNode }) {
  const { containerRef, box } = useHoverHighlight<HTMLDivElement>("[data-item-row]");
  return (
    <div ref={containerRef} className="relative -mx-3">
      <HoverHighlight box={box} />
      <ul className="flex flex-col">{children}</ul>
    </div>
  );
}

function ItemListBody({
  filter,
  emptyTitle,
  emptyDescription,
  emptyTone,
  searchQuery,
  layout = "list",
  openId,
  onOpen,
}: BodyProps) {
  const query = useInfiniteQuery(itemsQuery(filter));
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(new Set());
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const toast = useToast();
  const trash = useLibraryMutation(hako.items.trash, { openTrash: true });
  const refetch = useLibraryMutation(hako.items.refetchMany);
  const items = query.data?.pages.flatMap((page) => page.items) ?? [];
  const listKey = JSON.stringify(filter);
  const entries = useFoldingItems(items, listKey);
  // The list this view last showed with items in it, so emptying it here can celebrate.
  const hadItems = useRef<string>(undefined);
  if (items.length > 0) hadItems.current = listKey;
  const shown = entries.map((entry) => entry.item);
  const folds = new Map(entries.map((entry) => [entry.item.id, entry.fold]));
  const selectedIds = items.filter((item) => selected.has(item.id)).map((item) => item.id);
  const selecting = selectedIds.length > 0;
  const touch = useMediaQuery("(pointer: coarse)");

  function select(id: string, on: boolean) {
    setSelected((current) => {
      const next = new Set(current);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function refetchSelected() {
    refetch.mutate(selectedIds, {
      onSuccess: ({ refetched }) => {
        setSelected(new Set());
        toast.show({ message: fetchingAgainMessage(refetched.length) });
      },
      onError: (err) => toast.show({ message: errorMessage(err), tone: "danger" }),
    });
  }

  function trashSelected() {
    trash.mutate(selectedIds, {
      onSuccess: () => setSelected(new Set()),
      onError: (err) => toast.show({ message: errorMessage(err), tone: "danger" }),
    });
  }
  const totals = query.data?.pages[0]?.groups;

  if (query.isPending) {
    if (layout === "list") return <Skeleton variant="row" count={8} />;
    return (
      <div className="columns-3xs gap-4">
        {skeletonCards.map((key) => (
          <Skeleton key={key} variant="card" className="mb-4 break-inside-avoid" />
        ))}
      </div>
    );
  }
  if (query.isError) {
    return (
      <EmptyState
        icon="alert"
        title="Couldn't load items"
        description={errorMessage(query.error)}
      />
    );
  }
  if (shown.length === 0) {
    return (
      <EmptyState
        celebrate={hadItems.current === listKey}
        title={emptyTitle}
        {...(emptyDescription && { description: emptyDescription })}
        {...(emptyTone && { tone: emptyTone })}
      />
    );
  }

  function render(list: ItemSummary[]): ReactNode {
    if (layout === "board") {
      return (
        <ul className="columns-3xs gap-4">
          {list.map((item) => (
            <ItemCard
              key={item.id}
              item={item}
              open={item.id === openId}
              touch={touch}
              onOpen={onOpen}
            />
          ))}
        </ul>
      );
    }
    return (
      <RowList>
        {list.map((item) => (
          <ItemRow
            key={item.id}
            item={item}
            open={item.id === openId}
            touch={touch}
            onOpen={onOpen}
            showStatus={filter.status === undefined && filter.groupBy !== "status"}
            searchQuery={searchQuery}
            selected={selected.has(item.id)}
            selecting={selecting}
            onSelectedChange={(on) => select(item.id, on)}
            fold={folds.get(item.id)}
          />
        ))}
      </RowList>
    );
  }

  function toggle(key: string) {
    const next = new Set(collapsed);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setCollapsed(next);
  }

  const grouped = filter.groupBy && filter.groupBy !== "none";
  const byDay =
    layout === "list" && !grouped && (filter.sort === undefined || filter.sort === "newest");

  return (
    <div className="flex flex-col gap-4">
      {selecting && layout === "list" && (
        <div className="fixed inset-x-2 bottom-2 z-30 mb-safe flex animate-rise flex-wrap items-center gap-2 rounded-md border bg-raised px-3 py-2 shadow-float md:sticky md:top-2 md:bottom-auto md:z-10">
          <span className="flex-1 text-secondary text-sm">
            <RollingNumber value={selectedIds.length} /> item
            {selectedIds.length === 1 ? "" : "s"} selected
          </span>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setSelected(new Set(items.map((i) => i.id)))}
          >
            Select all
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>
            Clear
          </Button>
          <Button size="sm" icon="refresh" loading={refetch.isPending} onClick={refetchSelected}>
            Fetch again
          </Button>
          <Button
            size="sm"
            variant="danger"
            icon="trash"
            loading={trash.isPending}
            onClick={trashSelected}
          >
            Delete
          </Button>
        </div>
      )}
      {grouped
        ? groupItems(shown, totals).map((group) => {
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
        : byDay
          ? groupByDay(shown, (item) => item.createdAt, new Date(), { withWeek: true }).map(
              (group) => (
                <section key={group.key} aria-label={group.label}>
                  <h2 className="px-3 pt-4 pb-2 text-tertiary text-xs-medium">{group.label}</h2>
                  {render(group.items)}
                </section>
              ),
            )
          : render(shown)}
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

type ListPanelProps = {
  filter: ItemListQuery;
  itemId: string;
  onOpen(id: string): void;
  onClose(): void;
};

function ItemListPanel({ filter, itemId, onOpen, onClose }: ListPanelProps) {
  const query = useInfiniteQuery(itemsQuery(filter));
  const ids = query.data?.pages.flatMap((page) => page.items.map((item) => item.id)) ?? [];

  async function loadMore() {
    const loaded = ids.length;
    const result = await query.fetchNextPage();
    return result.data?.pages.flatMap((page) => page.items)[loaded]?.id;
  }

  return (
    <ItemPanel
      itemId={itemId}
      ids={ids}
      hasMore={query.hasNextPage}
      loadMore={loadMore}
      onOpen={onOpen}
      onClose={onClose}
    />
  );
}

export function ItemList(props: Props) {
  const panel = useItemPanel();
  return (
    <>
      <ItemListBody {...props} openId={panel.itemId} onOpen={panel.open} />
      {panel.itemId && (
        <ItemListPanel
          filter={props.filter}
          itemId={panel.itemId}
          onOpen={panel.open}
          onClose={panel.close}
        />
      )}
    </>
  );
}
