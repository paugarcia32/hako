import type { ItemDetail } from "@hako/schemas";
import { Icon } from "@hako/ui";
import { Link } from "@tanstack/react-router";
import { Fragment, type ReactNode } from "react";
import { fileDetails } from "../../lib/file-details.js";
import { domainOf, formatDuration, formatMonthYear, formatSavedAt } from "../../lib/format.js";
import { strategyLabel } from "../../lib/job-messages.js";
import { formatReadingTime } from "../../lib/reading-time.js";

type Props = { item: ItemDetail };

function SourceLink({ item }: Props) {
  const href = item.url ?? item.file?.originUrl;
  if (!href) return <span>{fileDetails(item)}</span>;
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1 text-secondary no-underline hover:text-primary hover:underline"
    >
      {domainOf(href) || item.siteName}
      <Icon name="external" size="nav" />
    </a>
  );
}

function metaParts(item: ItemDetail): ReactNode[] {
  const isVideo = item.type === "video";
  const parts: (ReactNode | undefined)[] = [<SourceLink key="source" item={item} />];
  if (isVideo) {
    parts.push(item.author);
    if (item.durationSeconds !== undefined) parts.push(formatDuration(item.durationSeconds));
  } else if (item.publishedAt) {
    parts.push(`Published ${formatMonthYear(item.publishedAt)}`);
  }
  parts.push(`Saved ${formatSavedAt(item.createdAt)}`);
  if (!isVideo) parts.push(formatReadingTime(item.wordCount));
  if (item.sourceFeed) {
    parts.push(
      <>
        From{" "}
        <Link
          to="/feeds/$feedId"
          params={{ feedId: item.sourceFeed.id }}
          search={{}}
          className="text-secondary no-underline hover:text-primary hover:underline"
        >
          {item.sourceFeed.title}
        </Link>
      </>,
    );
  }
  if (item.fetchedVia && item.fetchedVia !== "page") {
    parts.push(
      item.fetchedVia === "user"
        ? "Text pasted by you"
        : `Fetched via ${strategyLabel(item.fetchedVia)}`,
    );
  }
  return parts.filter((part) => part !== undefined && part !== "");
}

export function ItemMetaLine({ item }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-tertiary text-xs">
      {metaParts(item).map((part, index) => (
        <Fragment key={index}>
          {index > 0 && <span aria-hidden>·</span>}
          <span>{part}</span>
        </Fragment>
      ))}
    </div>
  );
}
