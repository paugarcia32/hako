// "Zero-downtime upgrades" → "zero-downtime-upgrades"; repeats get "-2", "-3".
export function headingIds(texts: string[]): string[] {
  const seen = new Map<string, number>();
  return texts.map((text) => {
    const base =
      text
        .toLowerCase()
        .normalize("NFKD")
        .replace(/[^\p{Letter}\p{Number}]+/gu, "-")
        .replace(/^-|-$/g, "") || "section";
    const count = (seen.get(base) ?? 0) + 1;
    seen.set(base, count);
    return count === 1 ? base : `${base}-${count}`;
  });
}

// The section being read: the last heading whose top is within `offset` px of the top of the view.
// At the end of the page the last sections can't scroll that far, so the last one counts as read.
export function currentHeading(tops: number[], offset: number, atEnd = false): number {
  if (atEnd && tops.length > 0) return tops.length - 1;
  let current = 0;
  tops.forEach((top, index) => {
    if (top <= offset) current = index;
  });
  return current;
}
