import type { ComponentProps } from "react";
import { cx } from "../lib/cx.js";
import { Icon } from "./icon.js";

type Props = Omit<ComponentProps<"button">, "children"> & {
  // "Fetching 4 items…"; nothing when no job is active.
  activeLabel?: string;
  failed: number;
};

// Always visible: "All fetched" when idle, the active count while jobs run, "N failed" otherwise.
export function ActivityIndicator({ activeLabel, failed, className, ...rest }: Props) {
  return (
    <button
      type="button"
      className={cx(
        "flex h-8 w-full cursor-pointer items-center gap-2 rounded-md px-2 text-left text-secondary text-sm transition-colors duration-fast ease-out hover:bg-hover hover:text-primary aria-expanded:bg-hover aria-expanded:text-primary",
        className,
      )}
      {...rest}
    >
      {activeLabel && <Icon name="loader" size="nav" spin className="text-warning" />}
      {!activeLabel && failed > 0 && <Icon name="alert" size="nav" className="text-danger" />}
      {!activeLabel && failed === 0 && (
        <Icon name="checkCircle" size="nav" className="text-success" />
      )}
      {activeLabel && <span className="shimmer min-w-0 flex-1 truncate">{activeLabel}</span>}
      {!activeLabel && failed > 0 && (
        <span className="min-w-0 flex-1 truncate">{failed} failed</span>
      )}
      {!activeLabel && failed === 0 && (
        <span className="min-w-0 flex-1 truncate text-tertiary">All fetched</span>
      )}
      {activeLabel && failed > 0 && (
        <span className="shrink-0 text-danger text-xs">{failed} failed</span>
      )}
      {!activeLabel && failed > 0 && <span className="shrink-0 text-tertiary text-xs">Review</span>}
    </button>
  );
}
