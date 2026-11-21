const millisecondsThreshold = 1e11;

export function parseEpoch(value: string | undefined): Date | undefined {
  const trimmed = value?.trim();
  if (!trimmed || !/^\d+$/.test(trimmed)) return undefined;
  const number = Number(trimmed);
  if (number === 0) return undefined;
  return new Date(number > millisecondsThreshold ? number : number * 1000);
}

export function parseDate(value: string | undefined): Date | undefined {
  const trimmed = value?.trim();
  if (!trimmed) return undefined;
  if (/^\d+$/.test(trimmed)) return parseEpoch(trimmed);
  const date = new Date(trimmed);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export function cleanTags(tags: readonly string[]): string[] {
  return tags.map((tag) => tag.trim()).filter((tag) => tag !== "");
}

export function splitList(value: string | undefined, separator: string): string[] {
  return cleanTags((value ?? "").split(separator));
}

export function blankToUndefined(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed === "" ? undefined : trimmed;
}

export function isSkippableUrl(url: string): boolean {
  return /^(javascript|place):/i.test(url);
}
