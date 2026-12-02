import { RollingNumber } from "@hako/ui";
import type { ReactNode } from "react";
import { SearchBar } from "../search/search-bar.js";

type Props = {
  title: string;
  icon?: ReactNode;
  subtitle?: string | undefined;
  count?: string | undefined;
  viewSwitcher?: ReactNode;
  sort?: ReactNode;
  filters?: ReactNode;
  actions?: ReactNode;
  searchPlaceholder?: string;
  searchHelp?: boolean;
};

export function PageHeader({
  title,
  icon,
  subtitle,
  count,
  viewSwitcher,
  sort,
  filters,
  actions,
  searchPlaceholder,
  searchHelp = true,
}: Props) {
  const trailing = sort || actions;
  return (
    <header className="mb-6 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          {icon}
          <div className="min-w-0">
            {count ? (
              <div className="flex items-baseline gap-3">
                <h1 className="truncate text-primary text-xl">{title}</h1>
                <RollingNumber value={count} className="shrink-0 text-base text-tertiary" />
              </div>
            ) : (
              <h1 className="truncate text-primary text-xl">{title}</h1>
            )}
            {subtitle && <p className="truncate text-sm text-tertiary">{subtitle}</p>}
          </div>
        </div>
        {viewSwitcher}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <SearchBar
          withHelp={searchHelp}
          {...(searchPlaceholder && { placeholder: searchPlaceholder })}
        />
        {trailing && <div className="flex-1" />}
        {sort}
        {filters}
        {actions}
      </div>
    </header>
  );
}
