export function absoluteHttpUrl(value: string | undefined, base: string): string | undefined {
  const raw = value?.trim();
  if (!raw || !URL.canParse(raw, base)) return undefined;
  const url = new URL(raw, base);
  return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : undefined;
}

export function parseDate(value: string | undefined): Date | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}
