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
        <ItemList filter={{ q: query }} searchQuery={query} emptyText="No results." />
      ) : (
        <p className="text-sm text-stone-500 dark:text-stone-400">
          Type in the search bar. Press ? next to it for filters.
        </p>
      )}
    </section>
  );
}
