export type SettingsPath =
  | "/settings/profile"
  | "/settings/appearance"
  | "/settings/api-keys"
  | "/settings/agent-activity"
  | "/settings/extension"
  | "/settings/import"
  | "/settings/export"
  | "/settings/fetching"
  | "/settings/trash"
  | "/settings/jobs";

export type SettingsNavItem = {
  label: string;
  to?: SettingsPath;
  alsoActiveUnder?: string[];
  badge?: "api-key-count" | "soon";
};
