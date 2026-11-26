import type { ReactNode } from "react";

type Props = { title: string; description?: ReactNode; actions?: ReactNode };

export function SettingsPageHeader({ title, description, actions }: Props) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div className="flex max-w-140 flex-col gap-1">
        <h1 className="text-primary text-xl">{title}</h1>
        {description && <p className="text-base text-secondary">{description}</p>}
      </div>
      {actions}
    </header>
  );
}
