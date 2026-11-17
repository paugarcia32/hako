import type { ReactNode } from "react";

type Props = { title: string; subtitle?: string; children?: ReactNode };

export function CenteredCard({ title, subtitle, children }: Props) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-stone-50 px-4 text-stone-800 dark:bg-stone-900 dark:text-stone-100">
      <div className="w-full max-w-sm">
        <h1 className="text-center font-semibold text-3xl tracking-tight">{title}</h1>
        {subtitle && (
          <p className="mt-2 text-center text-sm text-stone-500 dark:text-stone-400">{subtitle}</p>
        )}
        {children && <div className="mt-8">{children}</div>}
      </div>
    </main>
  );
}
