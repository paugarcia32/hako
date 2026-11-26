import { describe, expect, it } from "vitest";
import { isSettingsNavItemActive, settingsNavGroups } from "./settings-nav-items.js";

function activeLabels(pathname: string): string[] {
  return settingsNavGroups
    .flatMap((group) => group.items)
    .filter((item) => isSettingsNavItemActive(item, pathname))
    .map((item) => item.label);
}

describe("isSettingsNavItemActive", () => {
  it.each([
    ["/settings/profile", "Profile"],
    ["/settings/api-keys", "API keys"],
    ["/settings/imports/abc", "Import"],
    ["/settings/import", "Import"],
    ["/settings/agents/k1", "Agent activity"],
    ["/settings/agents/k1/operations/o1", "Agent activity"],
    ["/settings/jobs", "Background jobs"],
  ])("%s highlights only %s", (pathname, label) => {
    expect(activeLabels(pathname)).toEqual([label]);
  });

  it("highlights nothing for the disabled item or unknown paths", () => {
    expect(activeLabels("/settings")).toEqual([]);
    expect(activeLabels("/settings/importer")).toEqual([]);
  });
});
