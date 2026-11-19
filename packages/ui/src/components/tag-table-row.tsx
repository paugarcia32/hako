import type { ReactNode } from "react";
import { cx } from "../lib/cx.js";
import { Checkbox } from "./checkbox.js";

type Props = {
  name: string;
  // The name cell: the tag name, its origin icon, the rename field or Accept / Reject.
  nameCell: ReactNode;
  descriptionCell: ReactNode;
  countCell: ReactNode;
  lastUsedLabel: string;
  actions?: ReactNode;
  selected: boolean;
  onSelectedChange(selected: boolean): void;
  // The keyboard cursor (j/k).
  active?: boolean;
  suggested?: boolean;
  onFocus?(): void;
  className?: string;
};

export const tagTableGridClassName =
  "grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 sm:grid-cols-[auto_minmax(0,14rem)_minmax(0,1fr)_4rem_6rem_auto]";

export function TagTableHeader() {
  return (
    <div
      aria-hidden="true"
      className={cx(
        tagTableGridClassName,
        "h-8 border-b px-3 text-tertiary text-xs-medium max-sm:hidden",
      )}
    >
      <span className="size-4" />
      <span>Name</span>
      <span>Description</span>
      <span className="text-right">Items</span>
      <span>Last used</span>
      <span className="w-22" />
    </div>
  );
}

export function TagTableRow({
  name,
  nameCell,
  descriptionCell,
  countCell,
  lastUsedLabel,
  actions,
  selected,
  onSelectedChange,
  active,
  suggested,
  onFocus,
  className,
}: Props) {
  return (
    <li
      onFocus={onFocus}
      className={cx(
        tagTableGridClassName,
        "group/tag min-h-row-height rounded-md px-3 py-1 transition-colors duration-fast ease-out hover:bg-hover",
        selected && "bg-accent-soft hover:bg-accent-soft",
        active && "bg-hover inset-ring inset-ring-(--border-strong)",
        className,
      )}
    >
      <span className="flex">
        <Checkbox
          checked={selected}
          onCheckedChange={onSelectedChange}
          label={`Select ${name}`}
          hideLabel
        />
      </span>
      <span
        className={cx(
          "flex min-w-0 items-center gap-2 text-sm",
          suggested ? "text-tertiary" : "text-primary",
        )}
      >
        {nameCell}
      </span>
      <span className="min-w-0 text-secondary text-sm max-sm:col-start-2 max-sm:row-start-2">
        {descriptionCell}
      </span>
      <span className="text-right text-secondary text-sm tabular-nums max-sm:hidden">
        {countCell}
      </span>
      <span className="truncate text-tertiary text-xs max-sm:hidden">{lastUsedLabel}</span>
      <span
        className={cx(
          "flex w-22 items-center justify-end gap-0.5 opacity-0 focus-within:opacity-100 group-hover/tag:opacity-100 has-aria-expanded:opacity-100 max-sm:col-start-3 max-sm:row-start-1",
          active && "opacity-100",
        )}
      >
        {actions}
      </span>
    </li>
  );
}
