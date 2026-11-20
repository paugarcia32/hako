import type { ReactNode } from "react";
import { SearchBar } from "../search/search-bar.js";

type Props = {
  title: string;
  icon?: ReactNode;
  subtitle?: string | undefined;
  viewSwitcher?: ReactNode;
  sort?: ReactNode;
  filters?: ReactNode;
};

export function PageHeader({ title, icon, subtitle, viewSwitcher, sort, filters }: Props) {
  return (
    <header className="mb-6 flex flex-col gap-4">
      <div className="flex items-center gap-3">
        {icon}
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-primary text-xl">{title}</h1>
          {subtitle && <p className="truncate text-sm text-tertiary">{subtitle}</p>}
        </div>
        {viewSwitcher}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <SearchBar />
        {sort}
        {filters}
      </div>
    </header>
  );
}
