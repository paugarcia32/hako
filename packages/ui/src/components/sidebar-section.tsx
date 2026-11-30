import { type ReactNode, useState } from "react";
import { cx } from "../lib/cx.js";
import { Icon } from "./icon.js";

type Props = {
  label: string;
  action?: ReactNode;
  collapsible?: boolean;
  defaultCollapsed?: boolean;
  children: ReactNode;
  className?: string;
};

export function SidebarSection({
  label,
  action,
  collapsible,
  defaultCollapsed = false,
  children,
  className,
}: Props) {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const open = !collapsible || !collapsed;
  return (
    <section aria-label={label} className={cx("group/section flex flex-col", className)}>
      <div className="flex h-6 items-center justify-between px-2 text-tertiary text-xs-medium">
        {collapsible ? (
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setCollapsed((c) => !c)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-sm hover:text-secondary"
          >
            {label}
            <Icon
              name="chevronDown"
              size="nav"
              className={cx("transition-transform duration-fast ease-out", !open && "-rotate-90")}
            />
          </button>
        ) : (
          <h2>{label}</h2>
        )}
        {action && (
          <span className="inline-flex opacity-0 transition-opacity duration-fast ease-out focus-within:opacity-100 group-hover/section:opacity-100 touch:opacity-100">
            {action}
          </span>
        )}
      </div>
      {open && <div className="flex flex-col gap-0.5">{children}</div>}
    </section>
  );
}
