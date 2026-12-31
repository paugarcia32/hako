import type { AppSettings, SmartViewLayout } from "@hako/schemas";

// Undefined while the preference loads, so a page never shows a list and then jumps to the board.
export function resolveItemLayout(
  chosen: SmartViewLayout | undefined,
  settings: { data: AppSettings | undefined; isPending: boolean },
): SmartViewLayout | undefined {
  return chosen ?? settings.data?.defaultLayout ?? (settings.isPending ? undefined : "list");
}
