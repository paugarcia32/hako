import type { SmartViewColor } from "@hako/schemas";

export function colorToken(color: SmartViewColor): string | undefined {
  return color === "neutral" ? undefined : `project-${color}`;
}
