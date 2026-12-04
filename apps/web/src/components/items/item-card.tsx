import type { ItemSummary } from "@hako/schemas";
import {
  Button,
  cx,
  FetchIndicator,
  Icon,
  OriginMarker,
  ProjectBadge,
  Skeleton,
  TagChip,
  TypeIcon,
  useToast,
} from "@hako/ui";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { errorMessage } from "../../lib/error-message.js";
import { fetchReason, fetchShortReason } from "../../lib/fetch-error-message.js";
import { fetchIndicatorState } from "../../lib/fetch-progress-text.js";
import { fileDetails } from "../../lib/file-details.js";
import { domainOf, formatDuration, formatRowDate } from "../../lib/format.js";
import { hako } from "../../lib/hako-client.js";
import { onPlainClick } from "../../lib/on-plain-click.js";
import {
  showsOriginMarker,
  useOriginMarkerPreference,
} from "../../lib/origin-marker-preference.js";
import { itemReadingTime } from "../../lib/reading-time.js";
import { showsUrl } from "../../lib/shows-url.js";
import { colorToken } from "../../lib/smart-view-color.js";
import { useLibraryMutation } from "../../queries/use-library-mutation.js";
import { ItemActions } from "./item-actions.js";
import { NoteMarkers } from "./note-markers.js";

type Props = { item: ItemSummary; open?: boolean; touch?: boolean; onOpen(id: string): void };

export function ItemCard({ item, open = false, touch = false, onOpen }: Props) {
  const toast = useToast();
  const [active, setActive] = useState(false);
  const originMarkers = useOriginMarkerPreference();
  const retry = useLibraryMutation((_: undefined, mutation) =>
    hako.items.refetch(item.id, mutation),
  );
  const pending = item.fetchStatus === "pending";
  const failed = item.fetchStatus === "failed";
  const isVideo = item.type === "video";
  const showUrl = showsUrl(item);
  const source = item.siteName ?? (item.url ? domainOf(item.url) : fileDetails(item));
  const readingTime = itemReadingTime(item);

  return (
    <li
      data-item-id={item.id}
      data-flip-id={item.id}
      className={cx(
        "group/card relative mb-4 break-inside-avoid [--shimmer-delay:calc((sibling-index()-1)*var(--duration-stagger)*12)] overflow-hidden rounded-lg border bg-surface transition-colors duration-fast ease-out focus-within:border-strong hover:border-strong",
        (open || active) && "border-strong",
      )}
    >
      {isVideo ? (
        <div className="relative grid aspect-video place-items-center border-b bg-hover text-faint">
          {item.image && (
            <img
              src={hako.assetUrl(item.image.id, "card")}
              alt=""
              loading="lazy"
              data-card-cover
              className="absolute inset-0 size-full object-cover"
            />
          )}
          <span className="relative grid size-10 place-items-center rounded-full bg-inverse/70 text-inverse">
            <Icon name="play" size="card" />
          </span>
          {item.durationSeconds !== undefined && (
            <span className="absolute right-2 bottom-2 rounded-sm bg-inverse px-1 font-mono text-inverse text-mono-xs">
              {formatDuration(item.durationSeconds)}
            </span>
          )}
        </div>
      ) : (
        item.image && (
          <img
            src={hako.assetUrl(item.image.id, "card")}
            alt=""
            loading="lazy"
            data-card-cover
            width={item.image.width}
            height={item.image.height}
            className="max-h-48 w-full border-b bg-hover object-cover"
          />
        )
      )}
      <div className="flex flex-col gap-2 p-4">
        <div className="relative flex min-h-4 items-center justify-between gap-2">
          <TypeIcon type={item.type} size="nav" showLabel />
          {showsOriginMarker(originMarkers, item.agentName) && (
            <OriginMarker origin="agent" agent={item.agentName} label={item.agentName} />
          )}
          {pending && (
            <FetchIndicator
              state={fetchIndicatorState(item)}
              {...(item.fetchProgress?.state === "retrying" && {
                attempt: `${item.fetchProgress.attempt} of ${item.fetchProgress.maxAttempts}`,
              })}
            />
          )}
          {(failed || item.fetchStatus === "limited") && (
            <FetchIndicator
              state={item.fetchStatus}
              compact
              {...(fetchReason(item) && { reason: fetchReason(item) })}
            />
          )}
        </div>
        <Link
          data-item-link
          to="/items/$itemId"
          params={{ itemId: item.id }}
          search={{}}
          onClick={(event) => onPlainClick(event, () => onOpen(item.id))}
          className={cx(
            "no-underline after:absolute after:inset-0",
            showUrl
              ? "break-all font-mono text-mono-xs text-tertiary"
              : item.type === "post"
                ? "line-clamp-5 text-base text-primary"
                : "line-clamp-3 text-base-medium text-primary",
          )}
        >
          {showUrl ? item.url : item.title}
        </Link>
        {!pending && item.description && (
          <p className="line-clamp-3 text-secondary text-sm">{item.description}</p>
        )}
        {pending && <Skeleton variant="text" lines={2} className="pt-1" />}
        {failed && (
          <div className="relative flex items-center justify-between gap-2 pt-1">
            <span className="min-w-0 text-danger text-xs">
              {fetchShortReason(item) ?? "Fetch failed"}
            </span>
            <Button
              size="sm"
              icon="refresh"
              loading={retry.isPending}
              onClick={() =>
                retry.mutate(undefined, {
                  onError: (err) => toast.show({ message: errorMessage(err), tone: "danger" }),
                })
              }
            >
              Retry
            </Button>
          </div>
        )}
        {item.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 pt-1">
            {item.tags.map((tag) => (
              <TagChip
                key={tag}
                label={tag}
                {...(item.suggestedTags.includes(tag) && { variant: "suggested" as const })}
              />
            ))}
          </div>
        )}
        <div className="flex min-w-0 items-center justify-between gap-2 pt-1 text-tertiary text-xs">
          <span className="truncate">
            {source ? `${source} · ` : ""}
            {readingTime ? `${readingTime} · ` : ""}
            {formatRowDate(item.createdAt)}
          </span>
          <span className="flex shrink-0 items-center gap-2">
            <NoteMarkers counts={item.noteCounts} />
            {item.project && (
              <ProjectBadge
                name={item.project.name}
                color={colorToken(item.project.color)}
                icon={item.project.icon}
              />
            )}
          </span>
        </div>
      </div>
      {touch ? (
        <span className="absolute top-2 right-2 rounded-md border bg-surface shadow-float">
          <ItemActions item={item} variant="menu" />
        </span>
      ) : (
        <ItemActions
          item={item}
          onActiveChange={setActive}
          className={cx(
            "absolute top-2 right-2 rounded-md border bg-surface p-0.5 shadow-float transition-opacity duration-fast ease-out group-focus-within/card:pointer-events-auto group-focus-within/card:opacity-100 group-hover/card:pointer-events-auto group-hover/card:opacity-100",
            !active && "pointer-events-none opacity-0",
          )}
        />
      )}
    </li>
  );
}
