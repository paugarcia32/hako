import type { ComponentProps } from "react";
import { cx } from "../lib/cx.js";
import type { ButtonVariant } from "../models/button-variant.js";
import type { ControlSize } from "../models/control-size.js";
import type { IconName } from "../models/icon-name.js";
import { Icon } from "./icon.js";
import { Kbd } from "./kbd.js";

type Props = ComponentProps<"button"> & {
  variant?: ButtonVariant;
  size?: ControlSize;
  icon?: IconName;
  iconRight?: IconName;
  kbd?: string;
  loading?: boolean;
};

const variantClass: Record<ButtonVariant, string> = {
  primary: "border-transparent bg-accent text-on-accent enabled:hover:bg-accent-hover",
  secondary: "border-strong bg-surface text-primary enabled:hover:bg-hover",
  ghost: "border-transparent text-secondary enabled:hover:bg-hover enabled:hover:text-primary",
  danger: "border-transparent text-danger enabled:hover:bg-hover",
  link: "border-transparent text-accent underline-offset-2 enabled:hover:underline",
};

function shapeClass(variant: ButtonVariant, size: ControlSize): string {
  if (variant === "primary") return size === "md" ? "rounded-full px-4" : "rounded-full px-3";
  if (variant === "link") return "rounded-sm px-1";
  return size === "md" ? "rounded-md px-3" : "rounded-sm px-2";
}

export function buttonClassName(variant: ButtonVariant = "secondary", size: ControlSize = "md") {
  return cx(
    "inline-flex cursor-pointer select-none items-center justify-center whitespace-nowrap border text-sm-medium no-underline transition-colors duration-fast ease-out disabled:cursor-not-allowed disabled:opacity-45",
    size === "md" ? "h-control-md gap-1.5" : "h-control-sm gap-1",
    shapeClass(variant, size),
    variantClass[variant],
  );
}

export function Button({
  variant = "secondary",
  size = "md",
  icon,
  iconRight,
  kbd,
  loading,
  disabled,
  type = "button",
  className,
  children,
  ...rest
}: Props) {
  const iconSize = size === "sm" ? "nav" : "button";
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cx(buttonClassName(variant, size), className)}
      {...rest}
    >
      {loading ? (
        <Icon name="loader" size={iconSize} spin />
      ) : (
        icon && <Icon name={icon} size={iconSize} />
      )}
      {children}
      {iconRight && <Icon name={iconRight} size={iconSize} />}
      {kbd && <Kbd inverse={variant === "primary"}>{kbd}</Kbd>}
    </button>
  );
}
