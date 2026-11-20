import { Button, EmptyState } from "@hako/ui";
import { useSearch } from "@tanstack/react-router";
import { ItemList } from "../components/items/item-list.js";
import { PageHeader } from "../components/layout/page-header.js";
import { useOverlays } from "../lib/app-context.js";

export function SearchPage() {
  const { q } = useSearch({ from: "/search" });
  const query = q.trim();
  const overlays = useOverlays();

  return (
    <section>
      <PageHeader
        title="Search"
        subtitle={query || undefined}
        {...(query && {
          viewSwitcher: (
            <Button icon="filter" onClick={() => overlays.openNewSmartView(query)}>
              Save as smart view…
            </Button>
          ),
        })}
      />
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
