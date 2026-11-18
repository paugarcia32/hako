import { cx } from "../lib/cx.js";
import type { OriginKind } from "../models/origin-kind.js";
import { Icon } from "./icon.js";
import { Tooltip } from "./tooltip.js";

type Props = {
  origin: OriginKind;
  agent?: string;
  label?: string;
  compact?: boolean;
  showUser?: boolean;
  className?: string;
};

export function OriginMarker({ origin, agent, label, compact, showUser, className }: Props) {
  if (origin === "user" && !showUser) return null;
  const isAgent = origin === "agent";
  const text = label ?? (isAgent ? `Added by ${agent ?? "an agent"}` : "Added by you");
  const icon = <Icon name={isAgent ? "agent" : "user"} size="nav" />;
  const tone = isAgent ? "text-agent" : "text-tertiary";

  if (compact) {
    return (
      <Tooltip label={text}>
        <button
          type="button"
          aria-label={text}
          className={cx("inline-flex cursor-default rounded-sm", tone, className)}
        >
          {icon}
        </button>
      </Tooltip>
    );
  }

  return (
    <span
      className={cx("inline-flex items-center gap-1 whitespace-nowrap text-xs", tone, className)}
    >
      {icon}
      {text}
    </span>
  );
}
