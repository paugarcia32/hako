import { cx } from "../lib/cx.js";
import { Icon } from "./icon.js";
import { Tooltip } from "./tooltip.js";

type Props = { agent: string; className?: string };

export function TagOriginIcon({ agent, className }: Props) {
  const label = `Added by ${agent}`;
  return (
    <Tooltip label={label}>
      <span
        role="img"
        aria-label={label}
        className={cx("inline-flex shrink-0 text-agent", className)}
      >
        <Icon name="agent" size="nav" />
      </span>
    </Tooltip>
  );
}
