import { cx } from "../lib/cx.js";
import type { IconName } from "../models/icon-name.js";
import type { ItemStatusName } from "../models/item-status-name.js";
import { Icon } from "./icon.js";

type Props = { status: ItemStatusName; className?: string };

const statusLook: Record<ItemStatusName, { icon: IconName; label: string }> = {
  inbox: { icon: "inbox", label: "Inbox" },
  read: { icon: "check", label: "Read" },
  archived: { icon: "archive", label: "Archived" },
};

export function StatusPill({ status, className }: Props) {
  const { icon, label } = statusLook[status];
  return (
    <span
      className={cx(
        "inline-flex h-5 items-center gap-1 whitespace-nowrap rounded-full border border-strong pr-2 pl-1.5 text-secondary text-xs-medium",
        className,
      )}
    >
      <Icon name={icon} size="nav" />
      {label}
    </span>
  );
}
