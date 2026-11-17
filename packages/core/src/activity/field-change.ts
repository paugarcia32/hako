import type { JsonValue } from "@hako/db";

export function fieldChange(from: JsonValue | undefined, to: JsonValue | undefined): JsonValue {
  const change: Record<string, JsonValue> = {};
  if (from !== undefined) change.from = from;
  if (to !== undefined) change.to = to;
  return change;
}
