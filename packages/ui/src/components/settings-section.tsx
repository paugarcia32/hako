import type { ReactNode } from "react";
import { cx } from "../lib/cx.js";

type Props = {
  id?: string;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  className?: string;
};

export function SettingsSection({ id, title, description, children, className }: Props) {
  return (
    <section id={id} className={cx("flex flex-col", className)}>
      <h2 className="text-base-medium text-primary">{title}</h2>
      {description && <div className="mt-1 text-secondary text-sm">{description}</div>}
      <div className="mt-2 flex flex-col">{children}</div>
    </section>
  );
}
