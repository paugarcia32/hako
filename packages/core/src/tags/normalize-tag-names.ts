import { tagNameKey } from "@hako/db";
import { ValidationError } from "../errors.js";

export const maxTagNameLength = 64;

export function normalizeTagName(name: string): string {
  return name.trim().replace(/\s+/gu, " ");
}

export function sameTagName(a: string, b: string): boolean {
  return tagNameKey(normalizeTagName(a)) === tagNameKey(normalizeTagName(b));
}

export function requireTagName(name: string): string {
  const normalized = normalizeTagName(name);
  if (normalized.length === 0) {
    throw new ValidationError("invalid_tag_name", "A tag needs a name");
  }
  if (normalized.length > maxTagNameLength) {
    throw new ValidationError(
      "invalid_tag_name",
      `Tag names are at most ${maxTagNameLength} characters`,
      { max: maxTagNameLength },
    );
  }
  return normalized;
}

// Trimmed, deduplicated case-insensitively (first spelling wins) and sorted by key.
export function normalizeTagNames(names: string[]): string[] {
  const byKey = new Map<string, string>();
  for (const name of names.map(normalizeTagName)) {
    const key = tagNameKey(name);
    if (name.length > 0 && !byKey.has(key)) byKey.set(key, name);
  }
  return [...byKey.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([, n]) => n);
}
