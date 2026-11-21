import { cx } from "../lib/cx.js";

type Props = {
  time: string;
  label: string;
  target?: string;
  extraTargets?: number;
  undone?: boolean;
  onOpen(): void;
  className?: string;
};

export function OperationRow({
  time,
  label,
  target,
  extraTargets = 0,
  undone,
  onOpen,
  className,
}: Props) {
  return (
    <li className={className}>
      <button
        type="button"
        onClick={onOpen}
        className={cx(
          "flex min-h-row-height w-full cursor-pointer items-baseline gap-3 rounded-md px-2 py-2 text-left hover:bg-hover",
          undone && "text-tertiary",
        )}
      >
        <span className="w-12 shrink-0 text-tertiary text-xs tabular-nums">{time}</span>
        <span className={cx("min-w-0 truncate text-sm", undone ? "line-through" : "text-primary")}>
          {label}
        </span>
        {target && (
          <span className="min-w-0 flex-1 truncate text-secondary text-xs">
            {target}
            {extraTargets > 0 && <span className="ml-1 text-tertiary">+{extraTargets}</span>}
          </span>
        )}
        {!target && <span className="flex-1" />}
        {undone && (
          <span className="shrink-0 rounded-sm border px-1.5 text-tertiary text-xs">Undone</span>
        )}
      </button>
    </li>
  );
}
