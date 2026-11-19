import type { JsonValue } from "./json-value.js";

export type SettingsRepository = {
  get(key: string): JsonValue | undefined;
  set(key: string, value: JsonValue, updatedAt: Date): void;
};
