import { Slot } from "radix-ui";
import type { ComponentProps, ReactNode } from "react";
import { cx } from "../lib/cx.js";
import type { IconName } from "../models/icon-name.js";
import { Icon } from "./icon.js";
import { RollingNumber } from "./rolling-number.js";

type Props = Omit<ComponentProps<"button">, "children"> & {
  label: ReactNode;
  icon?: IconName;
  iconColor?: string;
  dot?: string;
  // Custom leading visual (e.g. a project icon) instead of `icon` or `dot`.
  leading?: ReactNode;
  count?: number | string;
  unread?: boolean;
  active?: boolean;
  spin?: boolean;
  trailing?: ReactNode;
  asChild?: boolean;
  children?: ReactNode;
};

export function SidebarItem({
  label,
  icon,
  iconColor,
  dot,
  leading,
  count,
  unread,
  active,
  spin,
  trailing,
  asChild,
  className,
  children,
  type = "button",
  ...rest
}: Props) {
  const Root = asChild ? Slot.Root : "button";
  return (
    <Root
      type={asChild ? undefined : type}
      aria-current={active ? "page" : undefined}
      data-sidebar-item
      className={cx(
        "relative flex h-8 w-full cursor-pointer items-center gap-2 rounded-md px-2 touch:h-10 text-left text-secondary text-sm no-underline transition-colors duration-fast ease-out not-in-data-highlight:hover:bg-hover hover:text-primary not-in-data-highlight:aria-[current=page]:bg-hover aria-[current=page]:text-sm-medium aria-[current=page]:text-primary",
        className,
      )}
      {...rest}
    >
      {asChild && <Slot.Slottable>{children}</Slot.Slottable>}
      {leading}
      {icon && iconColor && (
        <span className="inline-flex" style={{ color: `var(--${iconColor})` }}>
          <Icon name={icon} size="nav" spin={spin} />
        </span>
      )}
      {icon && !iconColor && <Icon name={icon} size="nav" spin={spin} />}
      {dot && !icon && (
        <span
          aria-hidden
          className="mx-0.75 size-2 shrink-0 rounded-full"
          style={{ backgroundColor: `var(--${dot})` }}
        />
      )}
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {count !== undefined && (
        <RollingNumber
          value={count}
          className={unread ? "text-primary text-xs-medium" : "text-tertiary text-xs"}
        />
      )}
      {trailing}
    </Root>
  );
}
