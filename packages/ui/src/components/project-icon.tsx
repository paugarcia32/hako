import { cx } from "../lib/cx.js";
import type { IconSize } from "../models/icon-size.js";
import type { ProjectIconName } from "../models/project-icon-name.js";
import { Icon } from "./icon.js";

type Props = {
  icon: ProjectIconName;
  // Color token such as "project-teal"; without one it uses the tertiary text color.
  color?: string | undefined;
  size?: IconSize;
  label?: string;
  className?: string;
};

// The dot sits in a box of the icon size, so rows mixing dots and glyphs stay aligned.
const boxClass: Record<IconSize, string> = {
  nav: "size-icon-nav",
  button: "size-icon-button",
  card: "size-icon-card",
};
const dotClass: Record<IconSize, string> = { nav: "size-2", button: "size-2.5", card: "size-3" };

export function ProjectIcon({ icon, color, size = "nav", label, className }: Props) {
  const style = color ? { color: `var(--${color})` } : undefined;
  if (icon === "dot") {
    const box = cx(
      "grid shrink-0 place-items-center",
      boxClass[size],
      !color && "text-tertiary",
      className,
    );
    const dot = <span className={cx("rounded-full bg-current", dotClass[size])} />;
    return label ? (
      <span role="img" aria-label={label} className={box} style={style}>
        {dot}
      </span>
    ) : (
      <span aria-hidden className={box} style={style}>
        {dot}
      </span>
    );
  }
  return (
    <span
      className={cx("inline-flex shrink-0", !color && "text-tertiary", className)}
      style={style}
    >
      <Icon name={icon} size={size} {...(label && { label })} />
    </span>
  );
}
