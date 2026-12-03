import { EmptyState, Icon, IconButton, SidePanel, Skeleton, Tooltip } from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useContext, useState } from "react";
import { createPortal } from "react-dom";
import { PanelSlotContext, useShortcut } from "../../lib/app-context.js";
import { errorMessage } from "../../lib/error-message.js";
import { hako } from "../../lib/hako-client.js";
import { panelPosition } from "../../lib/panel-position.js";
import { itemQuery } from "../../queries/library-queries.js";
import { ItemDetailContent } from "./item-detail-content.js";

type Props = {
  itemId: string;
  ids: string[];
  hasMore: boolean;
  loadMore(): Promise<string | undefined>;
  onOpen(id: string): void;
  onClose(): void;
};

const headerLinkClass =
  "inline-grid size-7 place-items-center rounded-md text-secondary transition-colors duration-fast ease-out hover:bg-hover hover:text-primary";

export function ItemPanel({ itemId, ids, hasMore, loadMore, onOpen, onClose }: Props) {
  const slot = useContext(PanelSlotContext);
  const navigate = useNavigate();
  const item = useQuery(itemQuery(itemId));
  const [loadingMore, setLoadingMore] = useState(false);
  const position = panelPosition(ids, itemId);
  const canGoNext = position.nextId !== undefined || (hasMore && !loadingMore);

  async function goNext() {
    if (position.nextId !== undefined) {
      onOpen(position.nextId);
      return;
    }
    if (!hasMore || loadingMore) return;
    setLoadingMore(true);
    try {
      const id = await loadMore();
      if (id) onOpen(id);
    } finally {
      setLoadingMore(false);
    }
  }

  function goPrevious() {
    if (position.previousId !== undefined) onOpen(position.previousId);
  }

  useShortcut("j", "Next item", () => void goNext());
  useShortcut("k", "Previous item", goPrevious);
  useShortcut(
    "f",
    "Open as full page",
    () => void navigate({ to: "/items/$itemId", params: { itemId }, search: {} }),
  );

  if (!slot) return null;

  const detail = item.data;
  const sourceHref = detail?.url ?? detail?.file?.originUrl;

  return createPortal(
    <>
      <div className="fixed inset-0 z-30 bg-overlay lg:hidden" aria-hidden onClick={onClose} />
      <div
        data-item-panel
        className="fixed inset-y-0 right-0 z-40 flex max-w-full animate-panel-in shadow-dialog lg:static lg:h-full lg:shadow-none [&_article>*:nth-child(2)]:[animation-delay:calc(var(--duration-stagger)*2)] [&_article>*:nth-child(3)]:[animation-delay:calc(var(--duration-stagger)*3)] [&_article>*:nth-child(n+4)]:[animation-delay:calc(var(--duration-stagger)*4)] [&_article>*]:animate-rise [&_article>*]:[animation-fill-mode:backwards]"
      >
        <SidePanel
          key={itemId}
          label="Item detail"
          flush
          onClose={onClose}
          crumb={
            <>
              <IconButton
                icon="chevronUp"
                label="Previous item"
                kbd="K"
                disabled={position.previousId === undefined}
                onClick={goPrevious}
              />
              <IconButton
                icon="chevronDown"
                label="Next item"
                kbd="J"
                disabled={!canGoNext}
                onClick={() => void goNext()}
              />
              {position.index >= 0 && (
                <span className="pl-1 tabular-nums">
                  {position.index + 1} of {position.total}
                  {hasMore && "+"}
                </span>
              )}
            </>
          }
          actions={
            <>
              {detail && (
                <Tooltip label={sourceHref ? "Open original" : "Download file"}>
                  <a
                    href={sourceHref ?? hako.items.fileUrl(itemId)}
                    {...(sourceHref ? { target: "_blank", rel: "noreferrer" } : { download: "" })}
                    aria-label={sourceHref ? "Open original" : "Download file"}
                    className={headerLinkClass}
                  >
                    <Icon name="external" />
                  </a>
                </Tooltip>
              )}
              <IconButton
                icon="expand"
                label="Open as full page"
                kbd="F"
                onClick={() =>
                  void navigate({ to: "/items/$itemId", params: { itemId }, search: {} })
                }
              />
              {/* TODO(panel-menu): "More actions" menu once item actions are shared with the detail content */}
            </>
          }
        >
          {item.isPending ? (
            <Skeleton variant="row" count={6} />
          ) : item.isError ? (
            <EmptyState
              icon="alert"
              title="Couldn't load this item"
              description={errorMessage(item.error)}
            />
          ) : (
            <ItemDetailContent key={item.data.id} item={item.data} onDeleted={onClose} />
          )}
        </SidePanel>
      </div>
    </>,
    slot,
  );
}
