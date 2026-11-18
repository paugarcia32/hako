import type { ReactNode } from "react";
import { cx } from "../lib/cx.js";

type Props = {
  label: ReactNode;
  description?: ReactNode;
  labelId?: string;
  children?: ReactNode;
  className?: string;
};

export function SettingsRow({ label, description, labelId, children, className }: Props) {
  return (
    <div
      className={cx(
        "flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b py-4 last:border-b-0",
        className,
      )}
    >
      <div className="min-w-0 max-w-120">
        <p id={labelId} className="text-base-medium text-primary">
          {label}
        </p>
        {description && <div className="mt-0.5 text-base text-secondary">{description}</div>}
      </div>
      {children && <div className="flex shrink-0 items-center gap-2">{children}</div>}
    </div>
  );
}
