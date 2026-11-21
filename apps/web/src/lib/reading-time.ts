const wordsPerMinute = 230;

export function readingMinutes(wordCount: number | undefined): number | undefined {
  if (!wordCount) return undefined;
  return Math.max(1, Math.round(wordCount / wordsPerMinute));
}

export function formatReadingTime(wordCount: number | undefined): string | undefined {
  const minutes = readingMinutes(wordCount);
  return minutes === undefined ? undefined : `${minutes} min read`;
}
