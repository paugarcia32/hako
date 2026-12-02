import { cx } from "../lib/cx.js";
import type { HoverBox } from "../models/hover-box.js";

type Props = {
  box: HoverBox | null;
  className?: string;
};

export function HoverHighlight({ box, className }: Props) {
  if (!box) return null;
  return (
    <span
      aria-hidden
      className={cx(
        "pointer-events-none absolute top-0 left-0 rounded-md bg-hover",
        box.animate ? "highlight-motion" : "transition-opacity duration-fast ease-out",
        !box.visible && "opacity-0",
        className,
      )}
      style={{ width: box.width, height: box.height, translate: `${box.x}px ${box.y}px` }}
    />
  );
}
