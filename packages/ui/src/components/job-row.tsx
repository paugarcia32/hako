import type { ReactNode } from "react";
import { cx } from "../lib/cx.js";
import type { IconName } from "../models/icon-name.js";
import type { JobRowState } from "../models/job-row-state.js";
import { Icon } from "./icon.js";

type Props = {
  state: JobRowState;
  title: string;
  // URLs are shown in mono, titles in the UI font.
  mono?: boolean;
  status?: ReactNode;
  // 0 to 1, when the job knows how far along it is.
  progress?: number;
  time?: string;
  actions?: ReactNode;
  onOpen?(): void;
  // Extra details below the row (the jobs page expands rows).
  children?: ReactNode;
  className?: string;
};

const stateIcon: Record<JobRowState, { name: IconName; className: string; spin?: boolean }> = {
  queued: { name: "clock", className: "text-tertiary" },
  running: { name: "loader", className: "text-warning", spin: true },
  retrying: { name: "loader", className: "text-warning", spin: true },
  done: { name: "check", className: "text-success" },
  failed: { name: "alert", className: "text-danger" },
  cancelled: { name: "x", className: "text-tertiary" },
};

const stateLabel: Record<JobRowState, string> = {
  queued: "Queued",
  running: "Running",
  retrying: "Retrying",
  done: "Done",
  failed: "Failed",
  cancelled: "Cancelled",
};

export function JobRow({
  state,
  title,
  mono,
  status,
  progress,
  time,
  actions,
  onOpen,
  children,
  className,
}: Props) {
  const icon = stateIcon[state];
  const titleClass = cx(
    "min-w-0 truncate text-left text-primary",
    mono ? "font-mono text-mono-xs" : "text-sm",
  );
  return (
    <li className={cx("flex flex-col gap-1 rounded-md px-2 py-2", className)}>
      <div className="flex items-start gap-3">
        <span className="mt-0.5 inline-flex shrink-0">
          <Icon
            name={icon.name}
            size="nav"
            spin={icon.spin}
            label={stateLabel[state]}
            className={icon.className}
          />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex min-w-0 items-baseline gap-3">
            {onOpen ? (
              <button
                type="button"
                onClick={onOpen}
                title={title}
                className={cx(titleClass, "flex-1 cursor-pointer rounded-sm hover:underline")}
              >
                {title}
              </button>
            ) : (
              <span title={title} className={cx(titleClass, "flex-1")}>
                {title}
              </span>
            )}
            {time && <span className="shrink-0 text-tertiary text-xs tabular-nums">{time}</span>}
          </div>
          {status && (
            <p
              className={cx(
                "min-w-0 truncate text-xs",
                state === "failed" ? "text-danger" : "text-tertiary",
              )}
            >
              {status}
            </p>
          )}
          {progress !== undefined && (
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(progress * 100)}
              aria-label={`${title} progress`}
              className="h-1 w-full overflow-hidden rounded-full bg-hover"
            >
              <div
                className="h-full rounded-full bg-(--text-tertiary) transition-[width] duration-base ease-out"
                style={{ width: `${Math.min(100, Math.max(0, progress * 100))}%` }}
              />
            </div>
          )}
        </div>
        {actions && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
      </div>
      {children && <div className="pl-7">{children}</div>}
    </li>
  );
}
