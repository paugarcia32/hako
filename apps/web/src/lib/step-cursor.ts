// -1 means no cursor yet: either direction lands on the first row.
export function stepCursor(index: number, delta: number, length: number): number {
  if (index < 0) return 0;
  return Math.min(Math.max(index + delta, 0), length - 1);
}
