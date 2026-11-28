export type Random = {
  next(): number;
  int(min: number, max: number): number;
  chance(p: number): boolean;
  pick<T>(values: readonly T[]): T;
  skewedIndex(length: number): number;
  logNormal(median: number, sigma: number): number;
};
