import type { ReactNode } from "react";
import { cx } from "../lib/cx.js";
import { Icon } from "./icon.js";

type Props = {
  id: string;
  label?: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  className?: string;
  children: ReactNode;
};

export function fieldMessageId(id: string): string {
  return `${id}-message`;
}

export function Field({ id, label, hint, error, className, children }: Props) {
  const message = error ?? hint;
  return (
    <div className={cx("flex min-w-0 flex-col gap-2", className)}>
      {label && (
        <label htmlFor={id} className="text-sm-medium text-primary">
          {label}
        </label>
      )}
      {children}
      {message && (
        <p
          id={fieldMessageId(id)}
          className={cx("text-xs", error ? "flex items-start gap-2 text-danger" : "text-tertiary")}
        >
          {error && <Icon name="alert" size="nav" className="shrink-0" />}
          {message}
        </p>
      )}
    </div>
  );
}

export function controlFrameClassName(invalid: boolean): string {
  return cx(
    "relative flex items-center gap-2 rounded-sm border bg-surface text-primary transition-colors duration-fast ease-out has-disabled:opacity-45",
    invalid
      ? "border-danger focus-within:ring-1 focus-within:ring-danger"
      : "border-control hover:border-(--text-tertiary) focus-within:border-focus-ring focus-within:ring-1 focus-within:ring-focus-ring",
  );
}

export const controlInputClassName =
  "h-full min-w-0 flex-1 bg-transparent text-inherit outline-none placeholder:text-tertiary focus-visible:outline-none disabled:cursor-not-allowed";
