import { cx } from "../lib/cx.js";
import type { SkeletonVariant } from "../models/skeleton-variant.js";

type Props = {
  variant?: SkeletonVariant;
  count?: number;
  lines?: number;
  media?: boolean;
  className?: string;
};

const blockClass = "block shrink-0 animate-pulse rounded-sm bg-hover";
const lineWidths = ["w-full", "w-11/12", "w-4/5", "w-3/5"];

function times(n: number): number[] {
  return Array.from({ length: n }, (_, i) => i);
}

export function Skeleton({
  variant = "block",
  count = 5,
  lines = 3,
  media = true,
  className,
}: Props) {
  if (variant === "row") {
    return (
      <div aria-busy className={cx("flex flex-col gap-px", className)}>
        {times(count).map((i) => (
          <div key={i} className="flex h-row-height items-center gap-3 px-3">
            <span className={cx(blockClass, "size-4")} />
            <span className={cx(blockClass, "h-3", i % 2 ? "w-2/5" : "w-1/2")} />
            <span className={cx(blockClass, "ml-auto h-3 w-12")} />
          </div>
        ))}
      </div>
    );
  }
  if (variant === "card") {
    return (
      <div aria-busy className={cx("overflow-hidden rounded-lg border bg-surface", className)}>
        {media && <span className={cx(blockClass, "aspect-16/10 w-full rounded-none")} />}
        <div className="flex flex-col gap-2 p-4">
          <span className={cx(blockClass, "h-3 w-16")} />
          <span className={cx(blockClass, "h-4 w-4/5")} />
          <span className={cx(blockClass, "h-3 w-3/5")} />
        </div>
      </div>
    );
  }
  if (variant === "text") {
    return (
      <div aria-busy className={cx("flex flex-col gap-2", className)}>
        {times(lines).map((i) => (
          <span key={i} className={cx(blockClass, "h-3", lineWidths[i % lineWidths.length])} />
        ))}
      </div>
    );
  }
  return <span aria-busy className={cx(blockClass, className)} />;
}
