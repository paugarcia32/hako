import { type ComponentProps, type ReactNode, useId } from "react";
import { cx } from "../lib/cx.js";
import type { ControlSize } from "../models/control-size.js";
import type { IconName } from "../models/icon-name.js";
import { controlFrameClassName, controlInputClassName, Field, fieldMessageId } from "./field.js";
import { Icon } from "./icon.js";
import { Kbd } from "./kbd.js";

type Props = Omit<ComponentProps<"input">, "size"> & {
  label?: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  icon?: IconName;
  kbd?: string;
  mono?: boolean;
  size?: ControlSize;
};

export function Input({
  label,
  hint,
  error,
  icon,
  kbd,
  mono,
  size = "md",
  id,
  className,
  ...rest
}: Props) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hasMessage = Boolean(error ?? hint);
  return (
    <Field id={inputId} label={label} hint={hint} error={error} className={className}>
      <div
        className={cx(
          controlFrameClassName(Boolean(error)),
          size === "md" ? "h-control-md px-3" : "h-control-sm px-2",
        )}
      >
        {icon && <Icon name={icon} size="nav" className="text-tertiary" />}
        <input
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={hasMessage ? fieldMessageId(inputId) : undefined}
          className={cx(controlInputClassName, mono ? "font-mono text-mono-xs" : "text-sm")}
          {...rest}
        />
        {kbd && <Kbd>{kbd}</Kbd>}
      </div>
    </Field>
  );
}
