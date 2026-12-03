import type { ItemStatus } from "@hako/schemas";
import { SmartViewLayout } from "@hako/schemas";
import { Button, type EmptyStateTone, Kbd, Menu, SegmentedControl } from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { ItemList } from "../components/items/item-list.js";
import { PageHeader } from "../components/layout/page-header.js";
import { SearchHelp } from "../components/search/search-help.js";
import { useOverlays, useShortcut } from "../lib/app-context.js";
import { formatItemCount } from "../lib/format.js";
import { formatKeys } from "../lib/format-keys.js";
import { statusSortLabels } from "../lib/status-sort-labels.js";
import { StatusPageSearch, StatusSort } from "../models/status-page-search.js";
import { itemStatusCountsQuery } from "../queries/library-queries.js";

type Props = {
  title: string;
  status?: ItemStatus;
  searchPlaceholder: string;
  showPasteHint?: boolean;
  emptyTitle: string;
  emptyDescription?: string;
  emptyTone?: EmptyStateTone;
};

const layoutOptions = [
  { value: "list", icon: "list", label: "List" },
  { value: "board", icon: "board", label: "Board" },
] as const;

export function StatusPage({
  title,
  status,
  searchPlaceholder,
  showPasteHint,
  emptyTitle,
  emptyDescription,
  emptyTone,
}: Props) {
  const {
    layout = "list",
    sort = "newest",
    item,
  } = StatusPageSearch.parse(useSearch({ strict: false }));
  const counts = useQuery(itemStatusCountsQuery);
  const navigate = useNavigate();
  const overlays = useOverlays();

  useShortcut("v", "Switch list or board", () =>
    setSearch({ layout: layout === "list" ? "board" : "list" }),
  );

  function setSearch(changes: StatusPageSearch) {
    void navigate({ to: ".", search: { layout, sort, ...(item && { item }), ...changes } });
  }

  return (
    <section>
      <PageHeader
        title={title}
        {...(counts.data && { count: formatItemCount(counts.data[status ?? "all"]) })}
        searchPlaceholder={searchPlaceholder}
        searchHelp={false}
        viewSwitcher={
          <SegmentedControl
            label="View"
            options={[...layoutOptions]}
            value={layout}
            onValueChange={(value) => {
              const next = SmartViewLayout.safeParse(value);
              if (next.success) setSearch({ layout: next.data });
            }}
          />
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
      <ItemList
        filter={{ ...(status && { status }), sort }}
        layout={layout}
        emptyTitle={emptyTitle}
        {...(emptyDescription && { emptyDescription })}
        {...(emptyTone && { emptyTone })}
      />
      {showPasteHint && (
        <p className="mt-8 flex items-center gap-1.5 px-3 text-tertiary text-xs touch:hidden">
          Paste a URL anywhere to save it to Inbox
          <Kbd>{formatKeys("mod+v")}</Kbd>
        </p>
      )}
    </section>
  );
}
