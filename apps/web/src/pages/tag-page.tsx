import { useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { ItemList } from "../components/items/item-list.js";
import { PageHeader } from "../components/layout/page-header.js";
import { StatusFilter } from "../components/search/status-filter.js";

export function TagPage() {
  const { tagName } = useParams({ from: "/tags/$tagName" });
  const { status } = useSearch({ from: "/tags/$tagName" });
  const navigate = useNavigate({ from: "/tags/$tagName" });

  return (
    <section>
      <PageHeader
        title={`#${tagName}`}
        filters={
          <StatusFilter
            value={status}
            onChange={(next) => void navigate({ search: { status: next } })}
          />
        }
      />
      <ItemList
        filter={{ tag: tagName, ...(status && { status }) }}
        emptyTitle={`Nothing tagged ${tagName} yet`}
        emptyDescription={`Items you tag ${tagName} show up here.`}
      />
    </section>
  );
}
