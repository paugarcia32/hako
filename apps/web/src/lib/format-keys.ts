import { parseKeys } from "./shortcut-registry.js";

const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.userAgent);

export function formatKeys(keys: string): string {
  if (keys.length > 1 && keys.includes(" ")) return keys.split(" ").map(formatKeys).join(" then ");
  const { key, mod, shift, alt } = parseKeys(keys);
  return [
    mod && (isMac ? "⌘" : "Ctrl"),
    alt && (isMac ? "⌥" : "Alt"),
    shift && (isMac ? "⇧" : "Shift"),
    key.length === 1 ? key.toUpperCase() : key,
  ]
    .filter(Boolean)
    .join(" ");
}
