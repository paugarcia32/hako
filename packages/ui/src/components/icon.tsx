import { HugeiconsIcon } from "@hugeicons/react";
import { iconGlyphs } from "../icons/icon-glyphs.js";
import { cx } from "../lib/cx.js";
import type { IconName } from "../models/icon-name.js";
import type { IconSize } from "../models/icon-size.js";

type Props = {
  name: IconName;
  size?: IconSize;
  spin?: boolean;
  label?: string;
  className?: string;
};

const sizeClass: Record<IconSize, string> = {
  nav: "size-icon-nav",
  button: "size-icon-button",
  card: "size-icon-card",
};

export function Icon({ name, size = "button", spin, label, className }: Props) {
  return (
    <HugeiconsIcon
      icon={iconGlyphs[name]}
      strokeWidth={1.5}
      className={cx("shrink-0", sizeClass[size], spin && "animate-spin", className)}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  );
}
