import { type ReactNode, useEffect } from "react";
import { cx } from "../lib/cx.js";
import { IconButton } from "./icon-button.js";

type Props = {
  label: string;
  crumb?: ReactNode;
  actions?: ReactNode;
  footer?: ReactNode;
  onClose?(): void;
  children: ReactNode;
  // Without padding the content lays out its own sections edge to edge.
  flush?: boolean;
  className?: string;
};

export function SidePanel({
  label,
  crumb,
  actions,
  footer,
  onClose,
  flush,
  children,
  className,
}: Props) {
  useEffect(() => {
    if (!onClose) return;
    const close = onClose;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.defaultPrevented) close();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <aside
      aria-label={label}
      className={cx("flex h-full w-panel-width max-w-full flex-col border-l bg-surface", className)}
    >
      <div className="flex h-12 shrink-0 items-center gap-1 border-b pr-3 pl-6">
        <div className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden whitespace-nowrap text-tertiary text-xs">
          {crumb}
        </div>
        {actions}
        {onClose && <IconButton icon="x" label="Close" kbd="Esc" onClick={onClose} />}
      </div>
      <div className={cx("flex-1 overflow-auto", !flush && "p-6")}>{children}</div>
      {footer && <div className="shrink-0 border-t px-6 py-3">{footer}</div>}
    </aside>
  );
}
