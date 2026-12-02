import type { ItemSummary } from "@hako/schemas";
import {
  Checkbox,
  cx,
  FetchIndicator,
  type FoldState,
  Kbd,
  OriginMarker,
  ProjectBadge,
  StatusPill,
  TagChip,
} from "@hako/ui";
import { Link } from "@tanstack/react-router";
import { useLayoutEffect, useRef, useState } from "react";
import { appendFilter } from "../../lib/append-filter.js";
import { fetchReason, fetchShortReason } from "../../lib/fetch-error-message.js";
import { fetchIndicatorState, fetchProgressText } from "../../lib/fetch-progress-text.js";
import { fileDetails } from "../../lib/file-details.js";
import { domainOf, formatDuration, formatRowDate } from "../../lib/format.js";
import { onPlainClick } from "../../lib/on-plain-click.js";
import { itemReadingTime } from "../../lib/reading-time.js";
import { showsUrl } from "../../lib/shows-url.js";
import { colorToken } from "../../lib/smart-view-color.js";
import { useLongPress } from "../../lib/use-long-press.js";
import { Favicon } from "./favicon.js";
import { ItemActions } from "./item-actions.js";
import { NoteMarkers } from "./note-markers.js";
import { SnippetText } from "./snippet-text.js";

type Props = {
  item: ItemSummary;
  showStatus: boolean;
  searchQuery?: string | undefined;
  selected?: boolean;
  selecting?: boolean;
  onSelectedChange?(selected: boolean): void;
  open?: boolean;
  touch?: boolean;
  onOpen(id: string): void;
  fold?: FoldState | undefined;
};

const maxTags = 2;
const metaLinkClass = "inline-flex min-w-0 shrink-0 rounded-sm no-underline";

export function ItemRow({
  item,
  showStatus,
  searchQuery,
  selected = false,
  selecting = false,
  onSelectedChange,
  open = false,
  touch = false,
  onOpen,
  fold,
}: Props) {
  const [active, setActive] = useState(false);
  const [opened, setOpened] = useState(fold !== "entering");
  const folded = fold === "leaving" || !opened;

  const rowRef = useRef<HTMLLIElement>(null);

  useLayoutEffect(() => {
    if (opened) return;
    // Reading the height commits the folded style, so opening transitions from it.
    rowRef.current?.getBoundingClientRect();
    setOpened(true);
  }, [opened]);
  // TODO(swipe-actions): swipe a row to archive it or mark it read.
  const longPress = useLongPress(
    touch && onSelectedChange ? () => onSelectedChange(!selected) : undefined,
  );
  const pending = item.fetchStatus === "pending";
  const showUrl = showsUrl(item);
  const readingTime = itemReadingTime(item);
  const failed = item.fetchStatus === "failed";
  const stateText = pending
    ? fetchProgressText(item.fetchProgress)
    : failed
      ? fetchShortReason(item)
      : undefined;
  const indicatorState = fetchIndicatorState(item);
  const unread = item.status === "inbox";
  const extraTags = item.tags.length - maxTags;
  const hasSnippets = (item.snippets?.length ?? 0) > 0;

  return (
    <li
      {...longPress}
      ref={rowRef}
      data-item-row
      inert={fold === "leaving"}
      className={cx(
        "group/row @container/row relative flex [--shimmer-delay:calc((sibling-index()-1)*var(--duration-stagger)*12)] flex-col justify-center gap-1 rounded-md border border-transparent px-3 fold-motion focus-within:border-strong",
        folded
          ? "h-0 min-h-0 overflow-hidden py-0 opacity-0"
          : hasSnippets
            ? "min-h-row-height py-1"
            : touch
              ? "h-11 select-none"
              : "h-row-height",
        selected && "bg-accent-soft",
        active && !selected && "bg-hover",
        open && "border-strong bg-hover",
      )}
    >
      <div className="relative flex min-h-5 items-center gap-3">
        <span className="grid size-4 shrink-0 place-items-center text-tertiary">
          {onSelectedChange && (
            <Checkbox
              checked={selected}
              onCheckedChange={onSelectedChange}
              label={`Select ${item.title}`}
              hideLabel
              className={cx(
                "col-start-1 row-start-1 transition-opacity duration-fast ease-out",
                !selecting &&
                  (touch
                    ? "invisible"
                    : "opacity-0 focus-within:opacity-100 group-hover/row:opacity-100"),
              )}
            />
          )}
          <span
            className={cx(
              "col-start-1 row-start-1 grid place-items-center",
              onSelectedChange &&
                (selecting
                  ? "invisible"
                  : !touch && "group-hover/row:invisible group-focus-within/row:invisible"),
            )}
          >
            <Favicon url={item.faviconUrl} type={item.type} />
          </span>
        </span>
        <div className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden">
          <Link
            to="/items/$itemId"
            params={{ itemId: item.id }}
            search={{}}
            onClick={(event) => {
              if (touch && selecting && onSelectedChange) {
                event.preventDefault();
                onSelectedChange(!selected);
                return;
              }
              onPlainClick(event, () => onOpen(item.id));
            }}
            className={
              showUrl
                ? cx(
                    "min-w-0 truncate font-mono text-mono-xs text-tertiary no-underline",
                    indicatorState === "pending" && "shimmer",
                  )
                : `min-w-0 animate-fade-in truncate no-underline transition-colors duration-base ease-out ${unread ? "text-primary text-sm-medium" : "text-secondary text-sm"}`
            }
          >
            {showUrl ? item.url : item.title}
          </Link>
          {!showUrl && (
            <span className="hidden shrink-0 animate-fade-in whitespace-nowrap text-tertiary text-xs @xl/row:inline">
              {item.siteName ?? (item.url ? domainOf(item.url) : fileDetails(item))}
              {item.durationSeconds !== undefined && ` · ${formatDuration(item.durationSeconds)}`}
              {readingTime && ` · ${readingTime}`}
            </span>
          )}
          {item.agentName && (
            <>
              <span className="hidden shrink-0 @xl/row:inline-flex">
                <OriginMarker origin="agent" agent={item.agentName} />
              </span>
              <span className="inline-flex shrink-0 @xl/row:hidden">
                <OriginMarker origin="agent" agent={item.agentName} compact />
              </span>
            </>
          )}
        </div>
        <div
          className={cx(
            "flex shrink-0 items-center gap-3",
            !touch && "group-focus-within/row:invisible group-hover/row:invisible",
            active && !touch && "invisible",
          )}
        >
          <NoteMarkers counts={item.noteCounts} />
          {item.project && (
            <Link
              className={cx(metaLinkClass, "max-w-40")}
              {...(searchQuery === undefined
                ? { to: "/projects/$projectId", params: { projectId: item.project.id } }
                : {
                    to: "/search",
                    search: { q: appendFilter(searchQuery, "project", item.project.name) },
                  })}
            >
              <span className="hidden min-w-0 @2xl/row:inline-flex">
                <ProjectBadge
                  name={item.project.name}
                  color={colorToken(item.project.color)}
                  icon={item.project.icon}
                />
              </span>
              <span className="inline-flex @2xl/row:hidden">
                <ProjectBadge
                  name={item.project.name}
                  color={colorToken(item.project.color)}
                  icon={item.project.icon}
                  compact
                />
              </span>
            </Link>
          )}
          {item.tags.length > 0 && (
            <span className="hidden animate-fade-in items-center gap-1 @3xl/row:flex">
              {item.tags.slice(0, maxTags).map((tag) => (
                <Link
                  key={tag}
                  className={metaLinkClass}
                  {...(searchQuery === undefined
                    ? { to: "/tags/$tagName", params: { tagName: tag } }
                    : { to: "/search", search: { q: appendFilter(searchQuery, "tag", tag) } })}
                >
                  <TagChip
                    label={tag}
                    {...(item.suggestedTags.includes(tag) && { variant: "suggested" as const })}
                  />
                </Link>
              ))}
              {extraTags > 0 && <span className="text-tertiary text-xs">+{extraTags}</span>}
            </span>
          )}
          {showStatus && <StatusPill status={item.status} />}
          {stateText && (
            <span
              className={cx(
                "hidden whitespace-nowrap text-xs @lg/row:inline",
                failed
                  ? "text-danger"
                  : indicatorState === "retrying"
                    ? "text-warning"
                    : "text-tertiary",
                indicatorState === "pending" && "shimmer",
              )}
            >
              {stateText}
            </span>
          )}
          <span className="w-16 text-right text-tertiary text-xs tabular-nums">
            {formatRowDate(item.createdAt)}
          </span>
          <span className="inline-flex size-4 items-center justify-center">
            <FetchIndicator
              state={indicatorState}
              compact
              {...(fetchReason(item) && { reason: fetchReason(item) })}
            />
          </span>
        </div>
        {touch && !selecting && <ItemActions item={item} variant="menu" />}
        <div
          className={cx(
            touch && "hidden",
            "absolute inset-y-0 right-0 flex items-center gap-1 pl-4 transition-opacity duration-fast ease-out group-focus-within/row:pointer-events-auto group-focus-within/row:opacity-100 group-hover/row:pointer-events-auto group-hover/row:opacity-100",
            selected ? "bg-accent-soft" : "bg-hover",
            !active && "pointer-events-none opacity-0",
          )}
        >
          <ItemActions item={item} onActiveChange={setActive} />
          <span className="ml-2 inline-flex items-center gap-1 whitespace-nowrap text-tertiary text-xs">
            <Kbd>↵</Kbd>
            Open
          </span>
        </div>
      </div>
      {item.snippets?.map((snippet) => (
        <div key={`${snippet.headingPath}:${snippet.text}`} className="pl-7">
          <SnippetText snippet={snippet} />
        </div>
      ))}
    </li>
  );
}
