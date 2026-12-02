import type { ReactNode } from "react";
import { cx } from "../lib/cx.js";
import type { EmptyStateTone } from "../models/empty-state-tone.js";
import type { IconName } from "../models/icon-name.js";
import { Icon } from "./icon.js";

type Props = {
  title: ReactNode;
  description?: ReactNode;
  icon?: IconName;
  action?: ReactNode;
  tone?: EmptyStateTone;
  // The user just emptied the list: the state rises and its check draws itself.
  celebrate?: boolean;
  className?: string;
};

export function EmptyState({
  title,
  description,
  icon,
  action,
  tone = "default",
  celebrate,
  className,
}: Props) {
  const drawn = tone === "done" && !icon;
  return (
    <div
      className={cx(
        "mx-auto flex max-w-90 flex-col items-center gap-2 px-6 py-12 text-center",
        celebrate && "animate-rise",
        className,
      )}
    >
      {drawn && (
        <div className="mb-2 grid size-10 place-items-center rounded-full bg-hover text-success">
          <svg
            aria-hidden
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-5"
          >
            <circle
              cx="12"
              cy="12"
              r="10"
              pathLength={1}
              transform="rotate(-90 12 12)"
              className={cx(celebrate && "animate-draw-ring")}
            />
            <path
              d="M8 12.5l2.5 2.5L16 9.5"
              pathLength={1}
              className={cx(celebrate && "animate-draw-tick")}
            />
          </svg>
        </div>
      )}
      {icon && (
        <div
          className={cx(
            "mb-2 grid size-10 place-items-center rounded-full bg-hover",
            tone === "done" ? "text-success" : "text-secondary",
          )}
        >
          <Icon name={icon} size="card" />
        </div>
      )}
      <p className="text-base-medium text-primary">{title}</p>
      {description && <p className="text-secondary text-sm">{description}</p>}
      {action && <div className="mt-3 flex gap-2">{action}</div>}
    </div>
  );
}
