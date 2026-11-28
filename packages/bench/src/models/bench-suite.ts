import type { BenchCase } from "./bench-case.js";
import type { BenchLibrary } from "./bench-library.js";

export type BenchSuite = {
  name: string;
  // Runs on a copy of the library, so its cases may write.
  writes?: boolean;
  cases: (library: BenchLibrary) => BenchCase[];
};
