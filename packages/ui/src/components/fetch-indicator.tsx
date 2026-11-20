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
    case "pending":
      return "Fetching…";
    case "retrying":
      return attempt ? `Retrying (${attempt})` : "Retrying…";
    case "failed":
      return "Fetch failed";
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
  const text = describe(state, attempt);
  const busy = state === "pending" || state === "retrying";
  const icon = busy ? (
    <Icon name="loader" size="nav" spin className="text-warning" />
  ) : (
    <Icon
      name={state === "failed" ? "alert" : "checkCircle"}
      size="nav"
      className={state === "failed" ? "text-danger" : "text-success"}
    />
  );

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
        state === "pending" && "text-tertiary",
        state === "ok" && "text-success",
        className,
      )}
    >
      {icon}
      {text}
      {reason && <span className="text-tertiary">· {reason}</span>}
      {state === "failed" && onRetry && (
        <Button variant="ghost" size="sm" icon="refresh" onClick={onRetry} className="ml-1">
          Retry
        </Button>
      )}
    </span>
  );
}
