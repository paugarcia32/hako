import type { SettingsNavGroup } from "../models/settings-nav-group.js";
import type { SettingsNavItem } from "../models/settings-nav-item.js";

export const settingsNavGroups: SettingsNavGroup[] = [
  {
    label: "Account",
    items: [
      { label: "Profile", to: "/settings/profile" },
      { label: "Appearance", to: "/settings/appearance" },
      { label: "Preferences", to: "/settings/preferences" },
    ],
  },
  {
    label: "Agents",
    items: [
      { label: "API keys", to: "/settings/api-keys", badge: "api-key-count" },
      {
        label: "Agent activity",
        to: "/settings/agent-activity",
        alsoActiveUnder: ["/settings/agents"],
      },
      { label: "Browser extension", to: "/settings/extension" },
    ],
  },
  {
    label: "Library",
    items: [
      { label: "Import", to: "/settings/import", alsoActiveUnder: ["/settings/imports"] },
      { label: "Export", to: "/settings/export" },
      { label: "Fetching", to: "/settings/fetching" },
      { label: "Trash", to: "/settings/trash" },
    ],
  },
  {
    label: "System",
    items: [
      { label: "Users", to: "/settings/users", adminOnly: true },
      { label: "Background jobs", to: "/settings/jobs" },
    ],
  },
];

// Users without the admin role don't see the admin pages.
export function visibleSettingsNavGroups(isAdmin: boolean): SettingsNavGroup[] {
  return settingsNavGroups.map((group) => ({
    ...group,
    items: group.items.filter((item) => isAdmin || !item.adminOnly),
  }));
}

export function isSettingsNavItemActive(item: SettingsNavItem, pathname: string): boolean {
  return [item.to, ...(item.alsoActiveUnder ?? [])].some(
    (base) => pathname === base || pathname.startsWith(`${base}/`),
  );
}
