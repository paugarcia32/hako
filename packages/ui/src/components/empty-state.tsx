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
  className?: string;
};

export function EmptyState({
  title,
  description,
  icon,
  action,
  tone = "default",
  className,
}: Props) {
  const iconName = icon ?? (tone === "done" ? "checkCircle" : undefined);
  return (
    <div
      className={cx(
        "mx-auto flex max-w-90 flex-col items-center gap-2 px-6 py-12 text-center",
        className,
      )}
    >
      {iconName && (
        <div
          className={cx(
            "mb-2 grid size-10 place-items-center rounded-full bg-hover",
            tone === "done" ? "text-success" : "text-secondary",
          )}
        >
          <Icon name={iconName} size="card" />
        </div>
      )}
      <p className="text-base-medium text-primary">{title}</p>
      {description && <p className="text-secondary text-sm">{description}</p>}
      {action && <div className="mt-3 flex gap-2">{action}</div>}
    </div>
  );
}
