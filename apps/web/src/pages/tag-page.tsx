import { useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { ItemList } from "../components/items/item-list.js";
import { LayoutSwitcher } from "../components/items/layout-switcher.js";
import { PageHeader } from "../components/layout/page-header.js";
import { StatusFilter } from "../components/search/status-filter.js";

export function TagPage() {
  const { tagName } = useParams({ from: "/tags/$tagName" });
  const search = useSearch({ from: "/tags/$tagName" });
  const { status, layout = "list" } = search;
  const navigate = useNavigate({ from: "/tags/$tagName" });

  return (
    <section>
      <PageHeader
        title={`#${tagName}`}
        viewSwitcher={
          <LayoutSwitcher
            value={layout}
            onChange={(next) => void navigate({ search: { ...search, layout: next } })}
          />
        }
        filters={
          <StatusFilter
            value={status}
            onChange={(next) => void navigate({ search: { ...search, status: next } })}
          />
        }
      />
      <ItemList
        filter={{ tag: tagName, ...(status && { status }) }}
        layout={layout}
        emptyTitle={`Nothing tagged ${tagName} yet`}
        emptyDescription={`Items you tag ${tagName} show up here.`}
      />
    </section>
  );
}
