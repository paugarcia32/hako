import type { ReactNode } from "react";

type Props = { title: string; children: ReactNode };

export function SettingsGroup({ title, children }: Props) {
  return (
    <section className="flex flex-col">
      <h2 className="text-tertiary text-xs-medium">{title}</h2>
      <div className="mt-2 flex flex-col">{children}</div>
    </section>
  );
}
