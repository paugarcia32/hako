import type { AppSettingsValues, SettingsUpdate, TrashRetention } from "@hako/core/settings";
import type { AppSettings, TrashRetentionDays, UpdateAppSettings } from "@hako/schemas";

function toDays(retention: TrashRetention): TrashRetentionDays {
  return retention === "never" ? null : retention;
}

export function toAppSettings(values: AppSettingsValues): AppSettings {
  return {
    trashRetentionDays: toDays(values.trashRetention),
    feedRefreshMinutes: values.feedRefreshMinutes,
    archiveFallback: values.archiveFallback,
    agentSessionGapMinutes: values.agentSessionGapMinutes,
    defaultLayout: values.defaultLayout,
  };
}

// The HTTP contract says null for "never"; core has no null.
export function toSettingsUpdate(input: UpdateAppSettings): SettingsUpdate {
  const update: SettingsUpdate = {};
  if (input.trashRetentionDays !== undefined) {
    update.trashRetention = input.trashRetentionDays ?? "never";
  }
  if (input.feedRefreshMinutes !== undefined) update.feedRefreshMinutes = input.feedRefreshMinutes;
  if (input.archiveFallback !== undefined) update.archiveFallback = input.archiveFallback;
  if (input.agentSessionGapMinutes !== undefined) {
    update.agentSessionGapMinutes = input.agentSessionGapMinutes;
  }
  if (input.defaultLayout !== undefined) update.defaultLayout = input.defaultLayout;
  return update;
}
