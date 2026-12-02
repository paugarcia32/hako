// The slot a dragged row lands in: one past every other row whose midpoint is above its centre.
export function dropIndex(midpoints: number[], from: number, centre: number): number {
  return midpoints.filter((mid, index) => index !== from && mid < centre).length;
}

// -1 / 1: the row slides up or down one slot to make room; 0: it stays.
export function shiftFor(index: number, from: number, to: number): -1 | 0 | 1 {
  if (index > from && index <= to) return -1;
  if (index < from && index >= to) return 1;
  return 0;
}
