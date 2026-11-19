import type { ReactNode } from "react";
import { cx } from "../lib/cx.js";
import type { IconName } from "../models/icon-name.js";
import { Button } from "./button.js";
import { Checkbox } from "./checkbox.js";
import { Icon } from "./icon.js";
import { IconButton } from "./icon-button.js";

type Props = {
  icon: IconName;
  // Replaces `icon`, e.g. a project icon in its color.
  leading?: ReactNode;
  // A text or a link to the read-only item.
  label: ReactNode;
  // Plain text for the checkbox and the expand button.
  name: string;
  origin?: ReactNode;
  deletedLabel: string;
  purgeLabel?: string;
  selected: boolean;
  onSelectedChange(selected: boolean): void;
  onRestore(): void;
  restoring?: boolean;
  expanded?: boolean;
  onExpandedChange?(expanded: boolean): void;
  children?: ReactNode;
  className?: string;
};

export function TrashEntryRow({
  icon,
  leading,
  label,
  name,
  origin,
  deletedLabel,
  purgeLabel,
  selected,
  onSelectedChange,
  onRestore,
  restoring,
  expanded,
  onExpandedChange,
  children,
  className,
}: Props) {
  return (
    <li className={cx("flex flex-col rounded-md", selected && "bg-accent-soft", className)}>
      <div className="flex min-h-row-height items-center gap-3 px-3 py-2">
        <Checkbox
          checked={selected}
          onCheckedChange={onSelectedChange}
          label={`Select ${name}`}
          hideLabel
        />
        {onExpandedChange ? (
          <IconButton
            icon={expanded ? "chevronDown" : "chevronRight"}
            label={expanded ? `Hide items of ${name}` : `Show items of ${name}`}
            size="sm"
            aria-expanded={expanded}
            onClick={() => onExpandedChange(!expanded)}
          />
        ) : null}
        {leading && <span className="-ml-1 grid shrink-0 place-items-center">{leading}</span>}
        {!onExpandedChange && !leading && (
          <span className="grid size-6 shrink-0 place-items-center text-tertiary">
            <Icon name={icon} size="nav" />
          </span>
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-3">
          <span className="min-w-0 truncate text-primary text-sm">{label}</span>
          <span className="flex shrink-0 items-center gap-2 text-tertiary text-xs">
            {origin}
            <span>{deletedLabel}</span>
            {purgeLabel && <span aria-hidden="true">·</span>}
            {purgeLabel && <span>{purgeLabel}</span>}
          </span>
        </div>
        <Button variant="ghost" size="sm" loading={restoring} onClick={onRestore}>
          Restore
        </Button>
      </div>
      {expanded && children && <div className="pb-2 pl-12">{children}</div>}
    </li>
  );
}
