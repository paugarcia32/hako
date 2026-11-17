import type { ReactNode } from "react";

type Props = { title: string; subtitle?: string | undefined; children?: ReactNode };

export function PageHeader({ title, subtitle, children }: Props) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-3">
      <div className="min-w-0 flex-1">
        <h1 className="truncate font-semibold text-xl">{title}</h1>
        {subtitle && <p className="text-sm text-stone-500 dark:text-stone-400">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}
