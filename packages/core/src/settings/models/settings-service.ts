import type { Actor } from "../../auth/models/actor.js";
import type { AppSettingsValues } from "./app-settings-values.js";
import type { SettingsUpdate } from "./settings-update.js";

export type SettingsService = {
  get(): AppSettingsValues;
  update(actor: Actor, update: SettingsUpdate): AppSettingsValues;
};
