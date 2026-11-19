import { cx } from "../lib/cx.js";
import type { ProjectIconName } from "../models/project-icon-name.js";
import { ProjectIcon } from "./project-icon.js";
import { Tooltip } from "./tooltip.js";

type Props = {
  name: string;
  // Color token such as "project-teal".
  color?: string | undefined;
  icon?: ProjectIconName;
  // Icon only, with the name in a tooltip.
  compact?: boolean;
  className?: string;
};

export function ProjectBadge({ name, color, icon = "dot", compact, className }: Props) {
  if (compact) {
    return (
      <Tooltip label={name}>
        <span className={cx("inline-flex cursor-default rounded-sm", className)}>
          <ProjectIcon icon={icon} color={color} label={name} />
        </span>
      </Tooltip>
    );
  }
  return (
    <span
      className={cx(
        "inline-flex min-w-0 items-center gap-1.5 whitespace-nowrap text-secondary text-xs",
        className,
      )}
    >
      <ProjectIcon icon={icon} color={color} />
      <span className="truncate">{name}</span>
    </span>
  );
}
