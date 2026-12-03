import type {
  ItemListQuery,
  ItemSummary,
  OrganizeItemsInput,
  SmartViewLayout,
} from "@hako/schemas";
import {
  Button,
  EmptyState,
  type EmptyStateTone,
  HoverHighlight,
  Icon,
  RollingNumber,
  Skeleton,
  useFlip,
  useFoldingItems,
  useHoverHighlight,
  useToast,
} from "@hako/ui";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useLocation } from "@tanstack/react-router";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { useUploads } from "../../lib/app-context.js";
import { flyCardToPanel, flyPanelToCard } from "../../lib/cover-flight.js";
import { errorMessage } from "../../lib/error-message.js";
import { fetchingAgainMessage } from "../../lib/fetching-again-message.js";
import { groupByDay } from "../../lib/group-by-day.js";
import { groupItems } from "../../lib/group-items.js";
import { hako } from "../../lib/hako-client.js";
import { useItemPanel } from "../../lib/use-item-panel.js";
import { useMediaQuery } from "../../lib/use-media-query.js";
import { itemsQuery } from "../../queries/library-queries.js";
import { useLibraryMutation } from "../../queries/use-library-mutation.js";
import { UploadCard } from "../files/upload-card.js";
import { UploadRow } from "../files/upload-row.js";
import { ProjectPickerDialog } from "../projects/project-picker-dialog.js";
import { AddTagsDialog } from "../tags/add-tags-dialog.js";
import { ItemCard } from "./item-card.js";
import { ItemListShortcuts, SelectionShortcuts } from "./item-list-shortcuts.js";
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
  const { containerRef, box } = useHoverHighlight<HTMLDivElement>(
    "[data-item-row]",
    "[data-item-row]:focus-within",
  );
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
  const organize = useLibraryMutation(hako.items.organizeMany, {});
  const [organizing, setOrganizing] = useState<"move" | "tag">();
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
  const selectedLabel = `${selectedIds.length} item${selectedIds.length === 1 ? "" : "s"}`;
  const touch = useMediaQuery("(pointer: coarse)");
  const uploads = useUploads();
  const pathname = useLocation({ select: (location) => location.pathname });
  const itemIds = new Set(items.map((item) => item.id));
  const pageUploads = uploads.uploads.filter(
    (upload) => upload.path === pathname && !(upload.itemId && itemIds.has(upload.itemId)),
  );
  const arrived = uploads.uploads.flatMap((upload) =>
    upload.itemId && itemIds.has(upload.itemId) ? [upload.itemId] : [],
  );
  const flip = useFlip<HTMLDivElement>(
    [...pageUploads.map((upload) => upload.id), ...shown.map((item) => item.id)].join(" "),
    layout === "board" ? "slow" : "base",
  );

  useEffect(() => {
    if (arrived.length > 0) uploads.settle(arrived);
  }, [arrived.join(" ")]);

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

  function organizeSelected(changes: Omit<OrganizeItemsInput, "ids">) {
    setOrganizing(undefined);
    organize.mutate(
      { ids: selectedIds, ...changes },
      {
        onSuccess: () => setSelected(new Set()),
        onError: (err) => toast.show({ message: errorMessage(err), tone: "danger" }),
      },
    );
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
  if (shown.length === 0 && pageUploads.length === 0) {
    return (
      <EmptyState
        celebrate={hadItems.current === listKey}
        title={emptyTitle}
        {...(emptyDescription && { description: emptyDescription })}
        {...(emptyTone && { tone: emptyTone })}
      />
    );
  }

  function render(list: ItemSummary[], withUploads = false): ReactNode {
    const uploading = withUploads ? pageUploads : [];
    if (layout === "board") {
      return (
        <ul className="columns-3xs gap-4">
          {uploading.map((upload) => (
            <UploadCard
              key={upload.id}
              upload={upload}
              onRetry={() => uploads.retry(upload.id)}
              onDismiss={() => uploads.dismiss(upload.id)}
            />
          ))}
          {list.map((item) => (
            <ItemCard
              key={item.id}
              item={item}
              open={item.id === openId}
              touch={touch}
              onOpen={(id) => {
                flyCardToPanel(id);
                onOpen(id);
              }}
            />
          ))}
        </ul>
      );
    }
    return (
      <RowList>
        {uploading.map((upload, index) => (
          <UploadRow
            key={upload.id}
            upload={upload}
            index={index}
            onRetry={() => uploads.retry(upload.id)}
            onDismiss={() => uploads.dismiss(upload.id)}
          />
        ))}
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
  const days = byDay
    ? groupByDay(shown, (item) => item.createdAt, new Date(), { withWeek: true })
    : [];
  // Uploads go at the top of "Today", which may not exist yet.
  const uploadsNeedToday = byDay && pageUploads.length > 0 && days[0]?.key !== "today";

  return (
    <div ref={flip.containerRef} className="flex flex-col gap-4">
      <ItemListShortcuts
        root={flip.containerRef}
        items={items}
        openId={openId}
        archiveRemovesRow={filter.status !== undefined}
        selected={selected}
        onSelect={select}
        onClearSelection={() => setSelected(new Set())}
      />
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
          <Button
            size="sm"
            icon="move"
            kbd="M"
            loading={organize.isPending && organize.variables?.projectId !== undefined}
            onClick={() => setOrganizing("move")}
          >
            Move…
          </Button>
          <Button
            size="sm"
            icon="tag"
            kbd="T"
            loading={organize.isPending && organize.variables?.addTags !== undefined}
            onClick={() => setOrganizing("tag")}
          >
            Tag…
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
          <SelectionShortcuts
            onMove={() => setOrganizing("move")}
            onTag={() => setOrganizing("tag")}
          />
        </div>
      )}
      <ProjectPickerDialog
        open={organizing === "move"}
        title="Move to project"
        description={selectedLabel}
        submitLabel="Move"
        onClose={() => setOrganizing(undefined)}
        onPick={(projectId) => organizeSelected({ projectId })}
      />
      <AddTagsDialog
        open={organizing === "tag"}
        description={selectedLabel}
        onClose={() => setOrganizing(undefined)}
        onAdd={(addTags) => organizeSelected({ addTags })}
      />
      {grouped && pageUploads.length > 0 && render([], true)}
      {uploadsNeedToday && (
        <section aria-label="Today">
          <h2 className="px-3 pt-4 pb-2 text-tertiary text-xs-medium">Today</h2>
          {render([], true)}
        </section>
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
          ? days.map((group, index) => (
              <section key={group.key} aria-label={group.label}>
                <h2 className="px-3 pt-4 pb-2 text-tertiary text-xs-medium">{group.label}</h2>
                {render(group.items, index === 0 && !uploadsNeedToday)}
              </section>
            ))
          : render(shown, true)}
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
          onClose={() => {
            if (props.layout === "board" && panel.itemId) flyPanelToCard(panel.itemId);
            panel.close();
          }}
        />
      )}
    </>
  );
}
