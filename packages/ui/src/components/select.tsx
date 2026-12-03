import { Select as SelectPrimitive } from "radix-ui";
import { type ReactNode, useId } from "react";
import { cx } from "../lib/cx.js";
import type { ControlSize } from "../models/control-size.js";
import type { IconName } from "../models/icon-name.js";
import type { SelectOption } from "../models/select-option.js";
import { controlFrameClassName, Field, fieldMessageId } from "./field.js";
import { Icon } from "./icon.js";

type Props = {
  value: string;
  onValueChange(value: string): void;
  options: SelectOption[];
  label?: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  placeholder?: string;
  icon?: IconName;
  iconClassName?: string;
  size?: ControlSize;
  disabled?: boolean;
  autoFocus?: boolean;
  name?: string;
  "aria-label"?: string;
  className?: string;
};

export function Select({
  value,
  onValueChange,
  options,
  label,
  hint,
  error,
  placeholder,
  icon,
  iconClassName,
  size = "md",
  disabled,
  autoFocus,
  name,
  "aria-label": ariaLabel,
  className,
}: Props) {
  const id = useId();
  return (
    <Field id={id} label={label} hint={hint} error={error} className={className}>
      <SelectPrimitive.Root
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        name={name}
      >
        <SelectPrimitive.Trigger
          id={id}
          autoFocus={autoFocus}
          aria-label={ariaLabel}
          aria-invalid={error ? true : undefined}
          aria-describedby={(error ?? hint) ? fieldMessageId(id) : undefined}
          className={cx(
            controlFrameClassName(Boolean(error)),
            "w-full cursor-pointer justify-between text-left text-sm outline-none focus-visible:border-focus-ring focus-visible:ring-1 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-45 data-placeholder:text-tertiary",
            size === "md" ? "h-control-md px-3" : "h-control-sm px-2",
          )}
        >
          <span className="flex min-w-0 items-center gap-2">
            {icon && <Icon name={icon} size="nav" className={iconClassName} />}
            <span className="truncate">
              <SelectPrimitive.Value placeholder={placeholder} />
            </span>
          </span>
          <SelectPrimitive.Icon>
            <Icon name="chevronDown" size="nav" className="text-tertiary" />
          </SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>
        <SelectPrimitive.Portal>
          <SelectPrimitive.Content
            position="popper"
            sideOffset={4}
            className="z-50 max-h-(--radix-select-content-available-height) min-w-(--radix-select-trigger-width) overflow-hidden rounded-md border bg-surface p-1 shadow-float"
          >
            <SelectPrimitive.Viewport>
              {options.map((option) => (
                <SelectPrimitive.Item
                  key={option.value}
                  value={option.value}
                  className="flex h-7.5 cursor-pointer select-none items-center gap-2 rounded-sm px-2 text-primary text-sm outline-none data-disabled:opacity-45 data-highlighted:bg-hover"
                >
                  <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
                  <SelectPrimitive.ItemIndicator className="ml-auto text-accent">
                    <Icon name="check" size="nav" />
                  </SelectPrimitive.ItemIndicator>
                </SelectPrimitive.Item>
              ))}
            </SelectPrimitive.Viewport>
          </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
      </SelectPrimitive.Root>
    </Field>
  );
}
