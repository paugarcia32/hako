import type { ItemSummary } from "@hako/schemas";
import { FetchIndicator, ProjectBadge, TagChip, TypeIcon } from "@hako/ui";
import { Link } from "@tanstack/react-router";
import { fetchReason } from "../../lib/fetch-error-message.js";
import { fileDetails } from "../../lib/file-details.js";
import { domainOf, formatRowDate } from "../../lib/format.js";
import { hako } from "../../lib/hako-client.js";
import { colorToken } from "../../lib/smart-view-color.js";
import { NoteMarkers } from "./note-markers.js";

type Props = { item: ItemSummary };

const maxTags = 3;

export function ItemCard({ item }: Props) {
  const pending = item.fetchStatus === "pending";
  return (
    <li className="flex">
      <Link
        to="/items/$itemId"
        params={{ itemId: item.id }}
        search={{}}
        className="flex w-full flex-col overflow-hidden rounded-lg border bg-surface no-underline transition-colors duration-fast ease-out hover:border-strong"
      >
        {item.image && (
          <img
            src={hako.assetUrl(item.image.id, "card")}
            alt=""
            loading="lazy"
            width={item.image.width}
            height={item.image.height}
            className="aspect-video w-full border-b object-cover"
          />
        )}
        <div className="flex flex-1 flex-col gap-2 p-3">
          <div className="flex items-center justify-between gap-2 text-tertiary text-xs uppercase">
            <TypeIcon type={item.type} size="nav" showLabel />
            <FetchIndicator
              state={item.fetchStatus}
              compact
              {...(fetchReason(item) && { reason: fetchReason(item) })}
            />
          </div>
          {item.tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {item.tags.slice(0, maxTags).map((tag) => (
                <TagChip
                  key={tag}
                  label={tag}
                  {...(item.suggestedTags.includes(tag) && { variant: "suggested" as const })}
                />
              ))}
            </div>
          )}
          <p
            className={
              pending
                ? "line-clamp-3 break-all font-mono text-mono-xs text-tertiary"
                : "line-clamp-3 text-primary text-sm-medium"
            }
          >
            {pending && item.url ? item.url : item.title}
          </p>
          {item.description && (
            <p className="line-clamp-3 text-secondary text-xs">{item.description}</p>
          )}
          <div className="mt-auto flex min-w-0 items-center gap-1.5 text-tertiary text-xs">
            <span className="truncate">
              {item.siteName ?? (item.url ? domainOf(item.url) : fileDetails(item))}
            </span>
            <span aria-hidden>·</span>
            <span className="shrink-0 tabular-nums">{formatRowDate(item.createdAt)}</span>
            <NoteMarkers counts={item.noteCounts} />
            {item.project && (
              <>
                <span aria-hidden>·</span>
                <ProjectBadge
                  name={item.project.name}
                  color={colorToken(item.project.color)}
                  icon={item.project.icon}
                />
              </>
            )}
          </div>
        </div>
      </Link>
    </li>
  );
}
