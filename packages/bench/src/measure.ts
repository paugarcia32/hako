import type { BenchCase } from "./models/bench-case.js";
import type { BenchResult } from "./models/bench-result.js";

const minRuns = 20;
const budgetMs = 1_000;

function percentile(sorted: number[], p: number): number {
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))] ?? 0;
}

export function measure(benchCase: BenchCase): BenchResult {
  const time = () => {
    const startedAt = performance.now();
    benchCase.run();
    return performance.now() - startedAt;
  };
  const firstMs = time();
  const samples: number[] = [];
  const until = performance.now() + budgetMs;
  while (samples.length < minRuns || performance.now() < until) samples.push(time());
  samples.sort((a, b) => a - b);
  return {
    name: benchCase.name,
    firstMs,
    medianMs: percentile(samples, 0.5),
    p95Ms: percentile(samples, 0.95),
    runs: samples.length,
  };
}
