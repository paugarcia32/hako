import { type TransitionEvent, useRef, useState } from "react";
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
const outlineClass =
  "pointer-events-none absolute inset-0 rounded-sm border transition-opacity duration-fast ease-out";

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
  const [wasSuggested] = useState(suggested);
  const [rejecting, setRejecting] = useState(false);
  const chipRef = useRef<HTMLSpanElement>(null);

  function reject() {
    const chip = chipRef.current;
    if (!chip || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onReject?.();
      return;
    }
    // Start the fold from the chip's real width, not from max-w-45.
    chip.style.maxWidth = `${chip.offsetWidth}px`;
    chip.getBoundingClientRect();
    setRejecting(true);
  }

  function finishReject(event: TransitionEvent<HTMLSpanElement>) {
    if (rejecting && event.target === event.currentTarget && event.propertyName === "max-width") {
      onReject?.();
    }
  }

  return (
    <span
      ref={chipRef}
      onTransitionEnd={finishReject}
      style={rejecting ? { maxWidth: 0 } : undefined}
      className={cx(
        "relative inline-flex max-w-45 items-center gap-1 overflow-hidden whitespace-nowrap rounded-sm transition-[max-width,padding,opacity,color] duration-base ease-out",
        size === "sm" ? "h-5 text-xs" : "h-6 text-sm",
        rejecting ? "px-0 opacity-0" : size === "sm" ? "px-1.5" : "px-2",
        suggested ? "text-tertiary" : "text-secondary",
        className,
      )}
    >
      <span
        aria-hidden
        className={cx(outlineClass, "border-control border-dashed", !suggested && "opacity-0")}
      />
      <span aria-hidden className={cx(outlineClass, "border-strong", suggested && "opacity-0")} />
      {wasSuggested && (
        <span
          aria-hidden={!suggested}
          className={cx(
            "inline-flex shrink-0 overflow-hidden transition-[max-width,margin,opacity] duration-base ease-out",
            suggested ? "max-w-4" : "-mr-1 max-w-0 opacity-0",
          )}
        >
          <Icon name="sparkle" size="nav" label="Suggested" />
        </span>
      )}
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
          disabled={rejecting}
          onClick={reject}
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
