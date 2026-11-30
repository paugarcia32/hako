import type { ItemSummary } from "@hako/schemas";
import { Skeleton } from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { domainOf, formatRowDate } from "../../lib/format.js";
import { onPlainClick } from "../../lib/on-plain-click.js";
import { useItemPanel } from "../../lib/use-item-panel.js";
import { relatedItemsQuery } from "../../queries/library-queries.js";
import { Favicon } from "./favicon.js";

type Props = { itemId: string };
type RowProps = { item: ItemSummary; onOpen?: ((id: string) => void) | undefined };

const loadingRows = 3;

function RelatedRow({ item, onOpen }: RowProps) {
  const site = item.siteName ?? (item.url ? domainOf(item.url) : undefined);
  return (
    <li>
      <Link
        to="/items/$itemId"
        params={{ itemId: item.id }}
        search={{}}
        onClick={(event) => onOpen && onPlainClick(event, () => onOpen(item.id))}
        className="flex h-row-height items-center gap-3 rounded-md px-3 no-underline transition-colors duration-fast ease-out hover:bg-hover focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-focus-ring"
      >
        <Favicon url={item.faviconUrl} type={item.type} />
        <span className="min-w-0 flex-1 truncate text-secondary text-sm">{item.title}</span>
        {site && (
          <span className="hidden shrink-0 truncate text-tertiary text-xs sm:inline">{site}</span>
        )}
        <span className="shrink-0 text-tertiary text-xs">{formatRowDate(item.createdAt)}</span>
      </Link>
    </li>
  );
}

export function ItemRelated({ itemId }: Props) {
  const related = useQuery(relatedItemsQuery(itemId));
  const panel = useItemPanel();
  if (related.isError || related.data?.items.length === 0) return null;
  return (
    <section aria-label="Related" className="flex flex-col gap-2 border-b px-6 pt-4 pb-6">
      <h2 className="text-tertiary text-xs-medium">Related</h2>
      {related.isPending ? (
        <Skeleton variant="row" count={loadingRows} />
      ) : (
        <ul className="-mx-3 flex flex-col">
          {related.data.items.map((item) => (
            <RelatedRow key={item.id} item={item} onOpen={panel.itemId ? panel.open : undefined} />
          ))}
        </ul>
      )}
    </section>
  );
}
