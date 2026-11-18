import { cx } from "../lib/cx.js";
import type { ControlSize } from "../models/control-size.js";
import type { TagChipVariant } from "../models/tag-chip-variant.js";
import { Icon } from "./icon.js";

type Props = {
  label: string;
  variant?: TagChipVariant;
  size?: ControlSize;
  onRemove?(): void;
  onAccept?(): void;
  onReject?(): void;
  className?: string;
};

const chipButtonClass =
  "-mr-0.75 inline-grid size-4 cursor-pointer place-items-center rounded-sm text-tertiary hover:bg-hover hover:text-primary";

export function TagChip({
  label,
  variant = "default",
  size = "sm",
  onRemove,
  onAccept,
  onReject,
  className,
}: Props) {
  const suggested = variant === "suggested";
  return (
    <span
      className={cx(
        "inline-flex max-w-45 items-center gap-1 whitespace-nowrap rounded-sm border",
        size === "sm" ? "h-5 px-1.5 text-xs" : "h-6 px-2 text-sm",
        suggested ? "border-control border-dashed text-tertiary" : "border-strong text-secondary",
        className,
      )}
    >
      {suggested && <Icon name="sparkle" size="nav" label="Suggested" />}
      <span className="truncate">{label}</span>
      {suggested && onAccept && (
        <button
          type="button"
          aria-label={`Accept tag ${label}`}
          className={chipButtonClass}
          onClick={onAccept}
        >
          <Icon name="check" size="nav" />
        </button>
      )}
      {suggested && onReject && (
        <button
          type="button"
          aria-label={`Reject tag ${label}`}
          className={chipButtonClass}
          onClick={onReject}
        >
          <Icon name="x" size="nav" />
        </button>
      )}
      {!suggested && onRemove && (
        <button
          type="button"
          aria-label={`Remove tag ${label}`}
          className={chipButtonClass}
          onClick={onRemove}
        >
          <Icon name="x" size="nav" />
        </button>
      )}
    </span>
  );
}
