import { cx } from "../lib/cx.js";
import { Icon } from "./icon.js";

type Props = { name: string; color?: string; className?: string };

export function ProjectBadge({ name, color, className }: Props) {
  return (
    <span
      className={cx(
        "inline-flex min-w-0 items-center gap-1.5 whitespace-nowrap text-secondary text-xs",
        className,
      )}
    >
      {color ? (
        <span
          aria-hidden
          className="size-2 shrink-0 rounded-full"
          style={{ backgroundColor: `var(--${color})` }}
        />
      ) : (
        <Icon name="folder" size="nav" className="text-tertiary" />
      )}
      <span className="truncate">{name}</span>
    </span>
  );
}
