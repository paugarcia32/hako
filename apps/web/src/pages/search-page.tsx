import { EmptyState } from "@hako/ui";
import { useSearch } from "@tanstack/react-router";
import { ItemList } from "../components/item-list.js";
import { PageHeader } from "../components/page-header.js";

export function SearchPage() {
  const { q } = useSearch({ from: "/search" });
  const query = q.trim();

  return (
    <section>
      <PageHeader title="Search" subtitle={query || undefined} />
      {query ? (
        <ItemList
          filter={{ q: query }}
          searchQuery={query}
          emptyTitle="No results"
          emptyDescription="Try fewer words, or check the filters with the button next to the search bar."
        />
      ) : (
        <EmptyState
          icon="search"
          title="Search your library"
          description="Type in the search bar. The filter button next to it lists the syntax."
        />
      )}
    </section>
  );
}
