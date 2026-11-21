import { hasText, isEmptyQuery, parseQuery } from "@hako/query";
import type { ItemListQuery } from "@hako/schemas";
import { EmptyState } from "@hako/ui";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { SearchFilterRow } from "../components/search/search-filter-row.js";
import { SearchPageInput } from "../components/search/search-page-input.js";
import { SearchResults } from "../components/search/search-results.js";
import { useOverlays, useShortcut } from "../lib/app-context.js";
import { useSearchText } from "../lib/use-search-text.js";

export function SearchPage() {
  const search = useSearch({ from: "/search" });
  const { q, sort } = search;
  const navigate = useNavigate({ from: "/search" });
  const overlays = useOverlays();
  const input = useRef<HTMLInputElement>(null);
  const { text, change, setNow } = useSearchText(q, (next) => {
    void navigate({ search: { ...search, q: next }, replace: true, resetScroll: false });
  });

  useEffect(() => {
    input.current?.focus();
  }, []);

  useShortcut("/", "Search", () => {
    input.current?.focus();
    input.current?.select();
  });

  const query = q.trim();
  const parsed = parseQuery(query);
  const byText = hasText(parsed);
  const filter: ItemListQuery = { q: query, ...(sort && { sort }) };

  return (
    <section className="flex max-w-210 flex-col gap-4">
      <h1 className="text-primary text-xl">Search</h1>
      <SearchPageInput value={text} onChange={change} onClear={() => setNow("")} inputRef={input} />
      <SearchFilterRow
        query={text}
        onChange={setNow}
        onSaveSmartView={() => overlays.openNewSmartView(text.trim())}
      />
      {isEmptyQuery(parsed) ? (
        <EmptyState
          icon="search"
          title="Search your library"
          description="Type to search titles and text. Filters like tag:rust or status:inbox work too."
        />
      ) : (
        <SearchResults
          filter={filter}
          byText={byText}
          sort={sort ?? (byText ? "relevance" : "newest")}
          onSortChange={(next) =>
            void navigate({
              search: { ...search, sort: next },
              replace: true,
              resetScroll: false,
            })
          }
        />
      )}
    </section>
  );
}
