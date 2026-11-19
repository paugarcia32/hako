import { ToggleGroup } from "radix-ui";
import { cx } from "../lib/cx.js";
import type { ColorOption } from "../models/color-option.js";

type Props = {
  options: ColorOption[];
  value: string;
  onValueChange(value: string): void;
  label: string;
  className?: string;
};

// Arrow keys move between swatches (roving focus from the Radix toggle group).
export function ColorPicker({ options, value, onValueChange, label, className }: Props) {
  return (
    <ToggleGroup.Root
      type="single"
      value={value}
      onValueChange={(next) => {
        if (next) onValueChange(next);
      }}
      aria-label={label}
      className={cx("flex flex-wrap gap-1", className)}
    >
      {options.map((option) => (
        <ToggleGroup.Item
          key={option.value}
          value={option.value}
          aria-label={option.label}
          title={option.label}
          className="grid size-7 cursor-pointer place-items-center rounded-md border border-transparent transition-colors duration-fast ease-out hover:bg-hover data-[state=on]:border-strong data-[state=on]:bg-hover"
        >
          <span
            aria-hidden
            className={cx("size-3 rounded-full", !option.token && "border border-strong")}
            style={option.token ? { backgroundColor: `var(--${option.token})` } : undefined}
          />
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
}
