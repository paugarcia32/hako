import type { ComponentProps } from "react";
import { cx } from "../lib/cx.js";
import type { ControlSize } from "../models/control-size.js";
import type { IconName } from "../models/icon-name.js";
import { Icon } from "./icon.js";
import { Tooltip } from "./tooltip.js";

type Props = Omit<ComponentProps<"button">, "children"> & {
  icon: IconName;
  label: string;
  kbd?: string;
  size?: ControlSize;
  active?: boolean;
};

const sizeClass: Record<ControlSize, string> = {
  md: "size-7 rounded-md touch:size-10",
  sm: "size-6 rounded-sm touch:size-8",
};

export function IconButton({
  icon,
  label,
  kbd,
  size = "md",
  active,
  type = "button",
  className,
  ...rest
}: Props) {
  return (
    <Tooltip label={label} kbd={kbd}>
      <button
        type={type}
        aria-label={label}
        aria-pressed={active}
        className={cx(
          "inline-grid shrink-0 cursor-pointer place-items-center text-secondary transition-colors duration-fast ease-out enabled:hover:bg-hover enabled:hover:text-primary disabled:cursor-not-allowed disabled:opacity-45 aria-expanded:bg-hover aria-expanded:text-primary",
          sizeClass[size],
          active && "bg-hover text-primary",
          className,
        )}
        {...rest}
      >
        <Icon name={icon} size={size === "sm" ? "nav" : "button"} />
      </button>
    </Tooltip>
  );
}
