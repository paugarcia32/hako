import type { ItemStatus } from "@hako/schemas";
import { Button, type EmptyStateTone, Kbd, Menu } from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { ItemList } from "../components/items/item-list.js";
import { LayoutSwitcher } from "../components/items/layout-switcher.js";
import { PageHeader } from "../components/layout/page-header.js";
import { SearchHelp } from "../components/search/search-help.js";
import { useOverlays } from "../lib/app-context.js";
import { formatItemCount } from "../lib/format.js";
import { formatKeys } from "../lib/format-keys.js";
import { statusSortLabels } from "../lib/status-sort-labels.js";
import { StatusPageSearch, StatusSort } from "../models/status-page-search.js";
import { itemStatusCountsQuery } from "../queries/library-queries.js";
import { useItemLayout } from "../queries/use-item-layout.js";

type Props = {
  title: string;
  status?: ItemStatus;
  searchPlaceholder: string;
  showPasteHint?: boolean;
  emptyTitle: string;
  emptyDescription?: string;
  emptyTone?: EmptyStateTone;
};

export function StatusPage({
  title,
  status,
  searchPlaceholder,
  showPasteHint,
  emptyTitle,
  emptyDescription,
  emptyTone,
}: Props) {
  const search = StatusPageSearch.parse(useSearch({ strict: false }));
  const { sort = "newest" } = search;
  const layout = useItemLayout(search.layout);
  const counts = useQuery(itemStatusCountsQuery);
  const navigate = useNavigate();
  const overlays = useOverlays();

  function setSearch(changes: StatusPageSearch) {
    void navigate({ to: ".", search: { ...search, ...changes } });
  }

  return (
    <section>
      <PageHeader
        title={title}
        {...(counts.data && { count: formatItemCount(counts.data[status ?? "all"]) })}
        searchPlaceholder={searchPlaceholder}
        searchHelp={false}
        viewSwitcher={
          layout && (
            <LayoutSwitcher value={layout} onChange={(next) => setSearch({ layout: next })} />
          )
        }
        sort={
          <Menu
            align="end"
            trigger={<Button icon="sort">{statusSortLabels[sort]}</Button>}
            items={StatusSort.options.map((option) => ({
              label: statusSortLabels[option],
              checked: option === sort,
              onSelect: () => setSearch({ sort: option }),
            }))}
          />
        }
        filters={<SearchHelp labelled />}
        actions={
          <Button
            variant="primary"
            icon="plus"
            title={`Add item · ${formatKeys("a")}`}
            onClick={overlays.openAddItem}
          >
            Add item
          </Button>
        }
      />
      {layout && (
        <ItemList
          filter={{ ...(status && { status }), sort }}
          layout={layout}
          emptyTitle={emptyTitle}
          {...(emptyDescription && { emptyDescription })}
          {...(emptyTone && { emptyTone })}
        />
      )}
      {showPasteHint && (
        <p className="mt-8 flex items-center gap-1.5 px-3 text-tertiary text-xs touch:hidden">
          Paste a URL anywhere to save it to Inbox
          <Kbd>{formatKeys("mod+v")}</Kbd>
        </p>
      )}
    </section>
  );
}
