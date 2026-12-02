import { EmptyState, Icon, Skeleton } from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { useParams, useSearch } from "@tanstack/react-router";
import { useRef } from "react";
import { ItemDetailContent } from "../components/items/item-detail-content.js";
import { ReaderContentsRail } from "../components/items/reader-contents-rail.js";
import { errorMessage } from "../lib/error-message.js";
import { itemQuery } from "../queries/library-queries.js";

export function ItemDetailPage() {
  const { itemId } = useParams({ from: "/items/$itemId" });
  const { existing } = useSearch({ from: "/items/$itemId" });
  const item = useQuery(itemQuery(itemId));
  const reader = useRef<HTMLDivElement>(null);

  if (item.isPending) {
    return (
      <div className="flex max-w-reader-measure flex-col gap-6 p-6">
        <Skeleton className="h-7 w-3/4" />
        <Skeleton variant="text" lines={5} />
      </div>
    );
  }
  if (item.isError) {
    return (
      <EmptyState
        icon="alert"
        title="Couldn't load this item"
        description={errorMessage(item.error)}
      />
    );
  }
  return (
    <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_minmax(0,var(--reader-measure))_minmax(0,1fr)] xl:gap-x-6">
      <div className="hidden xl:block">
        <ReaderContentsRail contentRef={reader} contentKey={item.data.contentMd ?? ""} />
      </div>
      <div ref={reader} className="flex max-w-reader-measure flex-col gap-4">
        {existing === true && (
          <p className="mx-6 flex items-center gap-2 rounded-md border px-4 py-3 text-secondary text-sm">
            <Icon name="checkCircle" size="nav" className="text-success" />
            This URL was already saved. Here it is.
          </p>
        )}
        <ItemDetailContent key={item.data.id} item={item.data} />
      </div>
    </div>
  );
}
