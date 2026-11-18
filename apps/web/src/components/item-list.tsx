import type { ItemListQuery, ItemStatus, ItemSummary } from "@hako/schemas";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { appendFilter } from "../lib/append-filter.js";
import { errorMessage } from "../lib/error-message.js";
import { domainOf, formatDate } from "../lib/format.js";
import { hako } from "../lib/hako-client.js";
import { itemsQuery } from "../queries/library-queries.js";
import { useLibraryMutation } from "../queries/use-library-mutation.js";
import { Favicon } from "./favicon.js";
import { FetchStatusBadge } from "./fetch-status-badge.js";
import { SnippetText } from "./snippet-text.js";
import { errorTextClass, secondaryButtonClass, smallButtonClass } from "./styles.js";

type Props = { filter: ItemListQuery; emptyText: string; searchQuery?: string };
type RowProps = { item: ItemSummary; searchQuery?: string | undefined };

const statusBadgeClass: Record<ItemStatus, string> = {
  inbox: "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300",
  read: "bg-stone-200 text-stone-700 dark:bg-stone-800 dark:text-stone-300",
  archived: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
};

const onError = (err: unknown) => window.alert(errorMessage(err));

function ItemRow({ item, searchQuery }: RowProps) {
  const setStatus = useLibraryMutation((status: ItemStatus) =>
    hako.items.update(item.id, { status }),
  );
  const remove = useLibraryMutation(() => hako.items.delete(item.id));
  const busy = setStatus.isPending || remove.isPending;

  function handleDelete() {
    if (window.confirm(`Delete "${item.title}"?`)) remove.mutate(undefined, { onError });
  }

  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <div className="mt-0.5">
        <Favicon url={item.faviconUrl} />
      </div>
      <div className="min-w-0 flex-1 space-y-1">
        <Link
          to="/items/$itemId"
          params={{ itemId: item.id }}
          search={{}}
          className="block truncate font-medium text-sm hover:underline"
        >
          {item.title}
        </Link>
        {item.description && (
          <p className="line-clamp-2 text-stone-600 text-xs dark:text-stone-400">
            {item.description}
          </p>
        )}
        {item.snippets?.map((snippet) => (
          <SnippetText key={`${snippet.headingPath}:${snippet.text}`} snippet={snippet} />
        ))}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-stone-500 text-xs dark:text-stone-400">
          <span>{item.siteName ?? domainOf(item.url)}</span>
          <FetchStatusBadge item={item} />
          {item.project &&
            (searchQuery === undefined ? (
              <Link
                to="/projects/$projectId"
                params={{ projectId: item.project.id }}
                className="hover:underline"
              >
                {item.project.name}
              </Link>
            ) : (
              <Link
                to="/search"
                search={{ q: appendFilter(searchQuery, "project", item.project.name) }}
                className="hover:underline"
              >
                {item.project.name}
              </Link>
            ))}
          {item.tags.map((tag) =>
            searchQuery === undefined ? (
              <Link
                key={tag}
                to="/tags/$tagName"
                params={{ tagName: tag }}
                className="hover:underline"
              >
                #{tag}
              </Link>
            ) : (
              <Link
                key={tag}
                to="/search"
                search={{ q: appendFilter(searchQuery, "tag", tag) }}
                className="hover:underline"
              >
                #{tag}
              </Link>
            ),
          )}
          <span className={`rounded px-1.5 py-0.5 ${statusBadgeClass[item.status]}`}>
            {item.status}
          </span>
          <span>{formatDate(item.createdAt)}</span>
        </div>
      </div>
      <div className="flex shrink-0 gap-1">
        {item.status === "inbox" && (
          <button
            type="button"
            className={smallButtonClass}
            disabled={busy}
            onClick={() => setStatus.mutate("read", { onError })}
          >
            Mark read
          </button>
        )}
        {item.status === "archived" ? (
          <button
            type="button"
            className={smallButtonClass}
            disabled={busy}
            onClick={() => setStatus.mutate("read", { onError })}
          >
            Unarchive
          </button>
        ) : (
          <button
            type="button"
            className={smallButtonClass}
            disabled={busy}
            onClick={() => setStatus.mutate("archived", { onError })}
          >
            Archive
          </button>
        )}
        <button type="button" className={smallButtonClass} disabled={busy} onClick={handleDelete}>
          Delete
        </button>
      </div>
    </li>
  );
}

export function ItemList({ filter, emptyText, searchQuery }: Props) {
  const query = useInfiniteQuery(itemsQuery(filter));
  const items = query.data?.pages.flatMap((page) => page.items) ?? [];

  if (query.isPending) return <p className="text-sm text-stone-500">Loading…</p>;
  if (query.isError) return <p className={errorTextClass}>{errorMessage(query.error)}</p>;
  if (items.length === 0) {
    return <p className="text-sm text-stone-500 dark:text-stone-400">{emptyText}</p>;
  }

  return (
    <div className="space-y-4">
      <ul className="divide-y divide-stone-200 rounded-md border border-stone-200 bg-white dark:divide-stone-800 dark:border-stone-800 dark:bg-stone-900">
        {items.map((item) => (
          <ItemRow key={item.id} item={item} searchQuery={searchQuery} />
        ))}
      </ul>
      {query.hasNextPage && (
        <button
          type="button"
          className={secondaryButtonClass}
          disabled={query.isFetchingNextPage}
          onClick={() => void query.fetchNextPage()}
        >
          Load more
        </button>
      )}
    </div>
  );
}
