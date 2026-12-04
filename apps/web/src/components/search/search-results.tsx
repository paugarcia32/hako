import type { ItemListQuery, ItemSort, ItemSummary, SearchSnippet } from "@hako/schemas";
import {
  Button,
  cx,
  EmptyState,
  Kbd,
  Menu,
  OriginMarker,
  ProjectBadge,
  Skeleton,
  Spinner,
  TagChip,
  TypeIcon,
} from "@hako/ui";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useShortcut } from "../../lib/app-context.js";
import { errorMessage } from "../../lib/error-message.js";
import { fileDetails } from "../../lib/file-details.js";
import { domainOf, formatDuration, formatRowDate } from "../../lib/format.js";
import { onPlainClick } from "../../lib/on-plain-click.js";
import {
  showsOriginMarker,
  useOriginMarkerPreference,
} from "../../lib/origin-marker-preference.js";
import { passageRef } from "../../lib/passage-ref.js";
import { passageTarget } from "../../lib/passage-target.js";
import { searchSortLabels, searchSorts } from "../../lib/search-sort-labels.js";
import { searchSummary } from "../../lib/search-summary.js";
import { colorToken } from "../../lib/smart-view-color.js";
import { useItemPanel } from "../../lib/use-item-panel.js";
import { itemsQuery } from "../../queries/library-queries.js";
import { ItemPanel } from "../items/item-panel.js";
import { SnippetText } from "../items/snippet-text.js";

type Props = {
  filter: ItemListQuery;
  byText: boolean;
  sort: ItemSort;
  onSortChange(sort: ItemSort): void;
};

type OpenAt = (item: ItemSummary, snippet?: SearchSnippet) => void;

function PassageShortcuts({ onMove, onOpen }: { onMove(step: 1 | -1): void; onOpen(): void }) {
  useShortcut("j", "Next passage", () => onMove(1));
  useShortcut("k", "Previous passage", () => onMove(-1));
  useShortcut("Enter", "Open passage", onOpen);
  return null;
}

function metaText(item: ItemSummary): string {
  const site = item.siteName ?? (item.url ? domainOf(item.url) : fileDetails(item));
  return [
    site,
    item.durationSeconds !== undefined && formatDuration(item.durationSeconds),
    formatRowDate(item.createdAt),
  ]
    .filter(Boolean)
    .join(" · ");
}

function ResultBlock({
  item,
  cursorSnippet,
  openAt,
}: {
  item: ItemSummary;
  cursorSnippet: SearchSnippet | undefined;
  openAt: OpenAt;
}) {
  const originMarkers = useOriginMarkerPreference();
  return (
    <li className="flex flex-col gap-2 border-b py-4">
      <div className="flex min-w-0 items-center gap-2">
        <TypeIcon type={item.type} className="shrink-0" />
        <Link
          to="/items/$itemId"
          params={{ itemId: item.id }}
          search={{}}
          onClick={(event) => onPlainClick(event, () => openAt(item))}
          className="min-w-0 truncate text-primary text-sm-medium no-underline hover:underline"
        >
          {item.title}
        </Link>
      </div>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pl-5.5">
        <span className="text-tertiary text-xs">{metaText(item)}</span>
        {item.project && (
          <ProjectBadge
            name={item.project.name}
            color={colorToken(item.project.color)}
            icon={item.project.icon}
          />
        )}
        {item.tags.map((tag) => (
          <TagChip key={tag} label={tag} />
        ))}
        {showsOriginMarker(originMarkers, item.agentName) && (
          <OriginMarker origin="agent" agent={item.agentName} />
        )}
      </div>
      {item.snippets && item.snippets.length > 0 && (
        <div className="flex flex-col pl-5.5">
          {item.snippets.map((snippet, index) => {
            const ref = passageRef(snippet, item.type);
            const focused = snippet === cursorSnippet;
            return (
              <Link
                key={`${index}:${snippet.text}`}
                to="/items/$itemId"
                params={{ itemId: item.id }}
                search={{}}
                aria-label={`Open at ${ref}`}
                data-cursor={focused || undefined}
                onClick={(event) => onPlainClick(event, () => openAt(item, snippet))}
                className={cx(
                  "-mx-3 flex gap-3 rounded-md px-3 py-2 no-underline hover:bg-hover",
                  focused && "bg-hover",
                )}
              >
                <span className="w-14 shrink-0 whitespace-nowrap pt-px font-mono text-accent text-mono-xs">
                  {ref}
                </span>
                <span className="min-w-0 flex-1">
                  <SnippetText snippet={snippet} variant="passage" />
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </li>
  );
}

export function SearchResults({ filter, byText, sort, onSortChange }: Props) {
  const query = useInfiniteQuery(itemsQuery(filter, true));
  const panel = useItemPanel();
  const navigate = useNavigate({ from: "/search" });
  const search = useSearch({ from: "/search" });
  const [cursor, setCursor] = useState(-1);
  const list = useRef<HTMLDivElement>(null);
  const items = query.data?.pages.flatMap((page) => page.items) ?? [];
  const passages = items.flatMap((item) =>
    (item.snippets ?? []).map((snippet) => ({ item, snippet })),
  );
  const cursorEntry = passages[cursor];

  useEffect(() => {
    if (cursor < 0) return;
    list.current?.querySelector("[data-cursor]")?.scrollIntoView({ block: "nearest" });
  }, [cursor]);

  const openAt: OpenAt = (item, snippet) => {
    const target = snippet ? passageTarget(snippet) : {};
    void navigate({
      search: { ...search, item: item.id, at: target.at, find: target.find },
      replace: panel.itemId !== undefined,
      resetScroll: false,
    });
  };

  function closePanel() {
    void navigate({
      search: { ...search, item: undefined, at: undefined, find: undefined },
      resetScroll: false,
    });
  }

  async function loadMore() {
    const loaded = items.length;
    const result = await query.fetchNextPage();
    return result.data?.pages.flatMap((page) => page.items)[loaded]?.id;
  }

  function move(step: 1 | -1) {
    if (passages.length === 0) return;
    setCursor((current) => Math.min(Math.max(current + step, 0), passages.length - 1));
  }

  if (query.isPending) return <Skeleton variant="row" count={5} />;
  if (query.isError) {
    return (
      <EmptyState icon="alert" title="Couldn't search" description={errorMessage(query.error)} />
    );
  }

  const refreshing = query.isFetching && !query.isFetchingNextPage;

  return (
    <>
      <div className="flex items-center justify-between gap-2 border-b py-2">
        <span className="flex items-center gap-2 text-tertiary text-xs">
          {searchSummary(items.length, passages.length, query.hasNextPage, byText)}
          {refreshing && <Spinner size="nav" label="Updating results" />}
        </span>
        <Menu
          align="end"
          trigger={
            <Button size="sm" variant="ghost" iconRight="chevronDown">
              {sort in searchSortLabels
                ? searchSortLabels[sort as keyof typeof searchSortLabels]
                : searchSortLabels.relevance}
            </Button>
          }
          items={searchSorts.map((value) => ({
            label: searchSortLabels[value],
            checked: sort === value,
            onSelect: () => onSortChange(value),
          }))}
        />
      </div>
      {items.length === 0 ? (
        <EmptyState title="No results" description="Try fewer words, or remove a filter." />
      ) : (
        <div
          ref={list}
          className={cx("transition-opacity duration-base ease-out", refreshing && "opacity-60")}
        >
          <ul aria-label="Results">
            {items.map((item) => (
              <ResultBlock
                key={item.id}
                item={item}
                cursorSnippet={cursorEntry?.item.id === item.id ? cursorEntry.snippet : undefined}
                openAt={openAt}
              />
            ))}
          </ul>
        </div>
      )}
      {query.hasNextPage && (
        <div className="pt-4">
          <Button loading={query.isFetchingNextPage} onClick={() => void query.fetchNextPage()}>
            Load more
          </Button>
        </div>
      )}
      {passages.length > 0 && (
        <p className="mt-2 flex items-center gap-2 text-tertiary text-xs touch:hidden">
          <Kbd>j</Kbd>
          <Kbd>k</Kbd>
          move between passages
          <Kbd>↵</Kbd>
          open at that spot
        </p>
      )}
      {panel.itemId ? (
        <ItemPanel
          itemId={panel.itemId}
          ids={items.map((item) => item.id)}
          hasMore={query.hasNextPage}
          loadMore={loadMore}
          onOpen={panel.open}
          onClose={closePanel}
        />
      ) : (
        <PassageShortcuts
          onMove={move}
          onOpen={() => cursorEntry && openAt(cursorEntry.item, cursorEntry.snippet)}
        />
      )}
    </>
  );
}
