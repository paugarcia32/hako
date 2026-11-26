import type { ImportSummary } from "@hako/schemas";
import { Button, Icon, Skeleton, useToast } from "@hako/ui";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { downloadTextFile } from "../../lib/download-text-file.js";
import { errorMessage } from "../../lib/error-message.js";
import { fetchShortReason } from "../../lib/fetch-error-message.js";
import { formatCount } from "../../lib/format.js";
import { failedUrlsText, importFailedItemsQuery } from "../../lib/import-history.js";
import { itemsQuery } from "../../queries/library-queries.js";
import { useImportActions } from "../../queries/use-import-actions.js";

type Props = { summary: ImportSummary };

const previewCount = 3;
const pageSize = 50;

export function ImportFailedItems({ summary }: Props) {
  const toast = useToast();
  const actions = useImportActions(summary.id);
  const pages = useInfiniteQuery(
    itemsQuery({ q: importFailedItemsQuery(summary.id), limit: pageSize }),
  );
  const [expanded, setExpanded] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const failed = summary.fetch?.failed ?? 0;
  const items = pages.data?.pages.flatMap((page) => page.items) ?? [];
  const visible = expanded ? items : items.slice(0, previewCount);
  const hidden = Math.max(failed, items.length) - visible.length;

  async function downloadList() {
    setDownloading(true);
    try {
      let more = pages.hasNextPage;
      let data = pages.data;
      while (more) {
        const next = await pages.fetchNextPage();
        more = next.hasNextPage;
        data = next.data;
      }
      const urls = (data?.pages ?? []).flatMap((page) =>
        page.items.flatMap((item) => (item.url ? [item.url] : [])),
      );
      downloadTextFile("failed-fetches.txt", failedUrlsText(urls));
    } catch (err) {
      toast.show({ message: errorMessage(err), tone: "danger" });
    } finally {
      setDownloading(false);
    }
  }

  return (
    <section aria-label="Failed to fetch" className="flex flex-col border-t">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-3 pb-2">
        <h3 className="text-tertiary text-xs-medium">Failed to fetch · {formatCount(failed)}</h3>
        <div className="flex gap-2">
          <Button
            size="sm"
            icon="refresh"
            loading={actions.retryFailed.isPending}
            onClick={() => actions.retryFailed.mutate()}
          >
            Retry {formatCount(failed)}
          </Button>
          <Button
            size="sm"
            icon="download"
            loading={downloading}
            disabled={items.length === 0}
            onClick={() => void downloadList()}
          >
            Download list
          </Button>
        </div>
      </div>
      {pages.isPending && <Skeleton variant="row" count={3} />}
      {pages.isError && (
        <p role="alert" className="px-4 pb-3 text-danger text-sm">
          {errorMessage(pages.error)}
        </p>
      )}
      <ul>
        {visible.map((item) => (
          <li key={item.id} className="flex items-center gap-3 border-t px-4 py-2">
            <Icon name="alert" size="nav" className="text-danger" />
            <Link
              to="/items/$itemId"
              params={{ itemId: item.id }}
              search={{}}
              className="min-w-0 flex-1 truncate font-mono text-mono-xs text-secondary no-underline hover:underline"
            >
              {item.url ?? item.title}
            </Link>
            <span className="shrink-0 text-danger text-xs">{fetchShortReason(item)}</span>
          </li>
        ))}
      </ul>
      {(hidden > 0 || (expanded && pages.hasNextPage)) && (
        <div className="border-t px-4 py-2">
          {expanded ? (
            <Button
              variant="link"
              size="sm"
              loading={pages.isFetchingNextPage}
              onClick={() => void pages.fetchNextPage()}
            >
              Load more
            </Button>
          ) : (
            <Button variant="link" size="sm" onClick={() => setExpanded(true)}>
              Show {formatCount(hidden)} more
            </Button>
          )}
        </div>
      )}
    </section>
  );
}
