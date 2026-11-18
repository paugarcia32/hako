import { ToggleGroup } from "radix-ui";
import { cx } from "../lib/cx.js";
import type { ControlSize } from "../models/control-size.js";
import type { SegmentOption } from "../models/segment-option.js";
import { Icon } from "./icon.js";

type Props = {
  options: SegmentOption[];
  value: string;
  onValueChange(value: string): void;
  label: string;
  size?: ControlSize;
  className?: string;
};

export function SegmentedControl({
  options,
  value,
  onValueChange,
  label,
  size = "md",
  className,
}: Props) {
  return (
    <ToggleGroup.Root
      type="single"
      value={value}
      onValueChange={(next) => {
        if (next) onValueChange(next);
      }}
      aria-label={label}
      className={cx("inline-flex gap-0.5 rounded-full bg-hover p-0.5", className)}
    >
      {options.map((option) => (
        <ToggleGroup.Item
          key={option.value}
          value={option.value}
          aria-label={option.ariaLabel}
          className={cx(
            "inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-transparent text-secondary text-sm-medium transition-colors duration-fast ease-out hover:text-primary data-[state=on]:border-default data-[state=on]:bg-raised data-[state=on]:text-primary",
            size === "md" ? "h-7" : "h-6",
            option.label ? "px-3" : "px-2",
          )}
        >
          {option.icon && <Icon name={option.icon} size="nav" />}
          {option.label}
          {option.count !== undefined && (
            <span className="text-tertiary text-xs tabular-nums">{option.count}</span>
          )}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
}
