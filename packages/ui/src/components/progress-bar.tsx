import { cx } from "../lib/cx.js";

type Props = {
  // 0 to 1.
  value: number;
  label: string;
  className?: string;
};

export function ProgressBar({ value, label, className }: Props) {
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
      aria-label={label}
      className={cx("h-1 w-full overflow-hidden rounded-full bg-hover", className)}
    >
      <div
        className="h-full rounded-full bg-(--text-tertiary) transition-[width] duration-base ease-out"
        style={{ width: `${Math.min(100, Math.max(0, value * 100))}%` }}
      />
    </div>
  );
}
