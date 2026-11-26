import { cx } from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { isSettingsNavItemActive, settingsNavGroups } from "../../lib/settings-nav-items.js";
import type { SettingsNavItem } from "../../models/settings-nav-item.js";
import { apiKeysQuery } from "../../queries/api-key-queries.js";

const linkClass =
  "flex h-8 shrink-0 items-center whitespace-nowrap rounded-md px-2 text-secondary text-sm no-underline hover:bg-hover hover:text-primary aria-[current=page]:bg-hover aria-[current=page]:text-primary aria-[current=page]:text-sm-medium";
const badgeClass = "ml-2 text-tertiary text-xs md:ml-auto";

function badgeText(item: SettingsNavItem, keyCount: number | undefined): string | undefined {
  if (item.badge === "soon") return "Soon";
  if (item.badge === "api-key-count") return keyCount?.toString();
  return undefined;
}

export function SettingsNav() {
  const pathname = useLocation({ select: (location) => location.pathname });
  const keys = useQuery(apiKeysQuery);
  const keyCount = keys.data?.length;
  const navRef = useRef<HTMLElement>(null);

  // On narrow screens the nav is one scrolling row; keep the current page in view.
  useEffect(() => {
    const nav = navRef.current;
    const current = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (nav && current) nav.scrollLeft = current.offsetLeft - nav.offsetLeft - 16;
  }, [pathname]);

  function renderItem(item: SettingsNavItem) {
    const badge = badgeText(item, keyCount);
    const content = (
      <>
        {item.label}
        {badge && <span className={badgeClass}>{badge}</span>}
      </>
    );
    if (!item.to) {
      return (
        <span
          key={item.label}
          aria-disabled="true"
          className={cx(linkClass, "cursor-default text-tertiary hover:bg-transparent")}
        >
          {content}
        </span>
      );
    }
    return (
      <Link
        key={item.label}
        to={item.to}
        search={{}}
        aria-current={isSettingsNavItemActive(item, pathname) ? "page" : undefined}
        className={linkClass}
      >
        {content}
      </Link>
    );
  }

  return (
    <nav
      ref={navRef}
      aria-label="Settings"
      className="flex shrink-0 gap-1 overflow-x-auto border-b bg-surface px-4 py-2 md:w-52 md:flex-col md:gap-4 md:overflow-visible md:border-b-0 md:border-l md:px-3 md:pt-12 md:pb-4"
    >
      {settingsNavGroups.map((group) => (
        <div key={group.label} className="flex gap-1 md:flex-col md:gap-0.5">
          <span className="hidden px-2 pb-1 text-tertiary text-xs-medium md:block">
            {group.label}
          </span>
          {group.items.map(renderItem)}
        </div>
      ))}
    </nav>
  );
}
