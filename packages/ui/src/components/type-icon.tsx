import { cx } from "../lib/cx.js";
import { itemTypeLook } from "../lib/item-type-look.js";
import type { IconSize } from "../models/icon-size.js";
import type { ItemTypeName } from "../models/item-type-name.js";
import { Icon } from "./icon.js";

type Props = { type: ItemTypeName; size?: IconSize; showLabel?: boolean; className?: string };

export function TypeIcon({ type, size = "nav", showLabel, className }: Props) {
  const { icon, label } = itemTypeLook[type];
  return (
    <span className={cx("inline-flex items-center gap-1.5 text-tertiary", className)}>
      <Icon name={icon} size={size} label={showLabel ? undefined : label} />
      {showLabel && <span className="text-xs-medium uppercase tracking-wide">{label}</span>}
    </span>
  );
}
