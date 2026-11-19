import type { AppSettingsValues, SettingsUpdate, TrashRetention } from "@hako/core/settings";
import type { AppSettings, TrashRetentionDays, UpdateAppSettings } from "@hako/schemas";

function toDays(retention: TrashRetention): TrashRetentionDays {
  return retention === "never" ? null : retention;
}

export function toAppSettings(values: AppSettingsValues): AppSettings {
  return { trashRetentionDays: toDays(values.trashRetention) };
}

// The HTTP contract says null for "never"; core has no null.
export function toSettingsUpdate(input: UpdateAppSettings): SettingsUpdate {
  if (input.trashRetentionDays === undefined) return {};
  return { trashRetention: input.trashRetentionDays ?? "never" };
}
