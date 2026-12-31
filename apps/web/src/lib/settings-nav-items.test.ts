import { describe, expect, it } from "vitest";
import {
  isSettingsNavItemActive,
  settingsNavGroups,
  visibleSettingsNavGroups,
} from "./settings-nav-items.js";

function activeLabels(pathname: string): string[] {
  return settingsNavGroups
    .flatMap((group) => group.items)
    .filter((item) => isSettingsNavItemActive(item, pathname))
    .map((item) => item.label);
}

describe("isSettingsNavItemActive", () => {
  it.each([
    ["/settings/profile", "Profile"],
    ["/settings/preferences", "Preferences"],
    ["/settings/api-keys", "API keys"],
    ["/settings/imports/abc", "Import"],
    ["/settings/import", "Import"],
    ["/settings/agents/k1", "Agent activity"],
    ["/settings/agents/k1/operations/o1", "Agent activity"],
    ["/settings/jobs", "Background jobs"],
    ["/settings/users", "Users"],
  ])("%s highlights only %s", (pathname, label) => {
    expect(activeLabels(pathname)).toEqual([label]);
  });

  it("shows Users only to admins", () => {
    const labels = (isAdmin: boolean) =>
      visibleSettingsNavGroups(isAdmin).flatMap((group) => group.items.map((item) => item.label));

    expect(labels(true)).toContain("Users");
    expect(labels(false)).not.toContain("Users");
    expect(labels(false)).toContain("Background jobs");
  });

  it("highlights nothing for unknown paths", () => {
    expect(activeLabels("/settings")).toEqual([]);
    expect(activeLabels("/settings/importer")).toEqual([]);
  });
});
