import { Checkbox as CheckboxPrimitive } from "radix-ui";
import { type ReactNode, useId } from "react";
import { cx } from "../lib/cx.js";
import { Icon } from "./icon.js";

type Props = {
  checked: boolean;
  indeterminate?: boolean;
  onCheckedChange(checked: boolean): void;
  label: ReactNode;
  hideLabel?: boolean;
  disabled?: boolean;
  className?: string;
};

export function Checkbox({
  checked,
  indeterminate,
  onCheckedChange,
  label,
  hideLabel,
  disabled,
  className,
}: Props) {
  const id = useId();
  return (
    <span className={cx("inline-flex items-center gap-2 text-secondary text-sm", className)}>
      <CheckboxPrimitive.Root
        id={id}
        checked={indeterminate ? "indeterminate" : checked}
        onCheckedChange={(state) => onCheckedChange(state === true)}
        disabled={disabled}
        className="grid size-4 shrink-0 cursor-pointer place-items-center rounded-sm border border-control bg-surface text-on-accent transition-colors duration-fast ease-out disabled:cursor-not-allowed disabled:opacity-45 data-[state=checked]:border-accent data-[state=indeterminate]:border-accent data-[state=checked]:bg-accent data-[state=indeterminate]:bg-accent"
      >
        <CheckboxPrimitive.Indicator>
          {indeterminate ? (
            <span className="block h-0.5 w-2 rounded-full bg-current" />
          ) : (
            <Icon name="check" size="nav" />
          )}
        </CheckboxPrimitive.Indicator>
      </CheckboxPrimitive.Root>
      <label htmlFor={id} className={cx("cursor-pointer", hideLabel && "sr-only")}>
        {label}
      </label>
    </span>
  );
}
