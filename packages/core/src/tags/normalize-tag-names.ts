export function normalizeTagName(name: string): string {
  return name.trim().toLowerCase();
}

export function normalizeTagNames(names: string[]): string[] {
  return [...new Set(names.map(normalizeTagName).filter((n) => n.length > 0))].sort();
}
