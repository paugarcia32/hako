import { type Repositories, type SmartViewLayout, smartViewLayouts } from "@hako/db";

export const defaultLayoutKey = "items.defaultLayout";

export function readDefaultLayout(repos: Pick<Repositories, "settings">): SmartViewLayout {
  const stored = repos.settings.get(defaultLayoutKey);
  return smartViewLayouts.find((layout) => layout === stored) ?? "list";
}
