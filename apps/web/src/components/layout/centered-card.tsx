import type { ReactNode } from "react";

type Props = { title: string; subtitle?: string; children?: ReactNode };

export function CenteredCard({ title, subtitle, children }: Props) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-app px-4 text-primary">
      <div className="w-full max-w-sm">
        <h1 className="text-center text-primary text-xl">{title}</h1>
        {subtitle && <p className="mt-2 text-center text-secondary text-sm">{subtitle}</p>}
        {children && <div className="mt-8 rounded-lg border bg-surface p-6">{children}</div>}
      </div>
    </main>
  );
}
