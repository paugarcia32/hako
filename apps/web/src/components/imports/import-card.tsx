import { buttonClassName, cx } from "@hako/ui";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { importItemsQuery } from "../../lib/import-history.js";

type ShellProps = {
  id: string;
  label: string;
  highlighted: boolean;
  children: ReactNode;
};

type HeaderProps = {
  title: ReactNode;
  filename: string;
  meta: string;
  actions?: ReactNode;
};

export function importCardId(id: string): string {
  return `import-${id}`;
}

export function ImportCard({ id, label, highlighted, children }: ShellProps) {
  return (
    <article
      id={importCardId(id)}
      aria-label={label}
      className={cx(
        "flex flex-col overflow-hidden rounded-lg border bg-surface transition-colors duration-base ease-out",
        highlighted && "border-focus-ring ring-1 ring-focus-ring",
      )}
    >
      {children}
    </article>
  );
}

export function ImportCardHeader({ title, filename, meta, actions }: HeaderProps) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 p-4">
      <div className="flex min-w-0 flex-col gap-0.5">
        <h2 className="flex items-center gap-2 text-base-medium text-primary">{title}</h2>
        <span className="text-tertiary text-xs">
          <span className="break-all font-mono text-mono-xs">{filename}</span> · {meta}
        </span>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function OpenImportedItemsLink({ id }: { id: string }) {
  return (
    <Link
      to="/search"
      search={{ q: importItemsQuery(id) }}
      className={buttonClassName("secondary", "sm")}
    >
      Open imported items
    </Link>
  );
}
