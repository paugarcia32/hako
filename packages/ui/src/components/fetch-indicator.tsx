import type { ReactNode } from "react";
import { cx } from "../lib/cx.js";
import type { FetchState } from "../models/fetch-state.js";
import { Button } from "./button.js";
import { Icon } from "./icon.js";
import { Tooltip } from "./tooltip.js";

type Props = {
  state: FetchState;
  reason?: string;
  attempt?: string;
  onRetry?(): void;
  showOk?: boolean;
  compact?: boolean;
  className?: string;
};

function describe(state: FetchState, attempt: string | undefined): string {
  switch (state) {
    case "queued":
      return "Queued";
    case "pending":
      return "Fetching…";
    case "retrying":
      return attempt ? `Retrying (${attempt})` : "Retrying…";
    case "failed":
      return "Fetch failed";
    case "limited":
      return "Only the link";
    case "ok":
    case "skipped":
      return "Fetched";
  }
}

export function FetchIndicator({
  state,
  reason,
  attempt,
  onRetry,
  showOk,
  compact,
  className,
}: Props) {
  if (state === "skipped" || (state === "ok" && !showOk)) return null;
  // While pending the shimmering text is the indicator, so rows show nothing.
  if (compact && state === "pending") return null;
  const text = describe(state, attempt);
  const busy = state === "pending" || state === "retrying";
  let icon: ReactNode = <Icon name="checkCircle" size="nav" className="text-success" />;
  if (state === "pending") icon = null;
  else if (busy) icon = <Icon name="loader" size="nav" spin className="text-warning" />;
  if (state === "queued") icon = <Icon name="clock" size="nav" className="text-tertiary" />;
  if (state === "failed") icon = <Icon name="alert" size="nav" className="text-danger" />;
  if (state === "limited") icon = <Icon name="link" size="nav" className="text-tertiary" />;

  if (compact) {
    const label = reason ? `${text} · ${reason}` : text;
    return (
      <Tooltip label={label}>
        <button
          type="button"
          aria-label={label}
          className={cx("inline-flex cursor-default rounded-sm", className)}
        >
          {icon}
        </button>
      </Tooltip>
    );
  }

  return (
    <span
      role="status"
      className={cx(
        "inline-flex items-center gap-1.5 whitespace-nowrap text-xs",
        state === "failed" && "text-danger",
        state === "retrying" && "text-warning",
        (state === "pending" || state === "queued" || state === "limited") && "text-tertiary",
        state === "ok" && "text-success",
        className,
      )}
    >
      {icon}
      <span className={cx(state === "pending" && "shimmer")}>{text}</span>
      {reason && <span className="text-tertiary">· {reason}</span>}
      {state === "failed" && onRetry && (
        <Button variant="ghost" size="sm" icon="refresh" onClick={onRetry} className="ml-1">
          Retry
        </Button>
      )}
    </span>
  );
}
