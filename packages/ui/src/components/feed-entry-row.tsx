import { type MouseEvent, type ReactNode, useState } from "react";
import { cx } from "../lib/cx.js";
import type { IconName } from "../models/icon-name.js";
import { Button } from "./button.js";
import { Icon } from "./icon.js";

type Props = {
  feedName: string;
  feedIcon: IconName;
  title: string;
  href?: string;
  summary?: ReactNode;
  time: string;
  unread: boolean;
  active?: boolean;
  // "Saved to Inbox" and the like, shown instead of the actions once saved.
  saved?: ReactNode;
  busy?: boolean;
  onOpen(): void;
  onFocusRow?(): void;
  onSave?(): void;
  onToProject?(): void;
  onDismiss?(): void;
  className?: string;
};

export function FeedEntryRow({
  feedName,
  feedIcon,
  title,
  href,
  summary,
  time,
  unread,
  active = false,
  saved,
  busy,
  onOpen,
  onFocusRow,
  onSave,
  onToProject,
  onDismiss,
  className,
}: Props) {
  const hasActions = Boolean(onSave || onToProject || onDismiss);
  const [savedOnMount] = useState(Boolean(saved));
  const titleClass = cx(
    "min-w-0 truncate no-underline transition-colors duration-base ease-out",
    unread ? "text-primary text-sm-medium" : "text-secondary text-sm",
  );

  function open(event: MouseEvent) {
    if (!href) event.preventDefault();
    onOpen();
  }

  return (
    <li
      onFocus={onFocusRow}
      onMouseEnter={onFocusRow}
      className={cx(
        "group/entry relative flex flex-col gap-1 rounded-md border border-transparent px-3 py-2 transition-colors duration-fast ease-out hover:bg-hover sm:flex-row sm:items-start sm:gap-4",
        active && "border-default bg-hover",
        className,
      )}
    >
      <span className="flex w-44 shrink-0 items-center gap-2 pt-px text-tertiary text-sm">
        <Icon name={feedIcon} size="nav" />
        <span className="min-w-0 truncate">{feedName}</span>
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <a
          href={href ?? "#"}
          target={href ? "_blank" : undefined}
          rel="noreferrer"
          onClick={open}
          className={cx(titleClass, "rounded-sm hover:text-primary")}
        >
          {title}
        </a>
        {summary && <p className="min-w-0 truncate text-sm text-tertiary">{summary}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-4 sm:min-h-6">
        {hasActions && (
          <span
            className={cx(
              "items-center gap-2",
              active
                ? "flex"
                : "hidden group-focus-within/entry:flex group-hover/entry:flex touch:flex",
            )}
          >
            {onSave && (
              <Button size="sm" icon="inbox" kbd="s" disabled={busy} onClick={onSave}>
                Save
              </Button>
            )}
            {onToProject && (
              <Button size="sm" icon="folder" kbd="m" disabled={busy} onClick={onToProject}>
                To project…
              </Button>
            )}
            {onDismiss && (
              <Button size="sm" variant="ghost" kbd="e" disabled={busy} onClick={onDismiss}>
                Dismiss
              </Button>
            )}
          </span>
        )}
        <span
          className={cx(
            "items-center gap-4 text-tertiary text-xs",
            hasActions && active
              ? "hidden"
              : hasActions
                ? "flex group-focus-within/entry:hidden group-hover/entry:hidden touch:hidden"
                : "flex",
          )}
        >
          {saved && (
            <span
              className={cx(
                "inline-flex items-center gap-1 text-secondary",
                !savedOnMount && "animate-fade-in",
              )}
            >
              <Icon
                name="check"
                size="nav"
                className={cx("text-success", !savedOnMount && "drawn-check")}
              />
              {saved}
            </span>
          )}
          <span className="tabular-nums">{time}</span>
        </span>
      </div>
    </li>
  );
}
