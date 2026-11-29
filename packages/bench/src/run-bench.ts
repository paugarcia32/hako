import { queryPlans } from "@hako/db/testing";
import { measure } from "./measure.js";
import type { BenchResult } from "./models/bench-result.js";
import type { BenchSuite } from "./models/bench-suite.js";
import { benchProfile, closeLibrary, copyLibrary, openLibrary } from "./open-library.js";
import { benchSuites } from "./suites/index.js";

const args = process.argv.slice(2);
const showPlans = args.includes("--plans");
const filters = args.filter((arg) => !arg.startsWith("--"));
const suites = benchSuites.filter(
  (suite) => filters.length === 0 || filters.some((f) => suite.name.includes(f)),
);
if (suites.length === 0) {
  throw new Error(
    `No suite matches ${filters.join(", ")}: ${benchSuites.map((s) => s.name).join(", ")}`,
  );
}

const ms = (value: number) => value.toFixed(value < 1 ? 3 : 1).padStart(9);
const row = (r: BenchResult) =>
  `  ${r.name.padEnd(32)}${ms(r.firstMs)}${ms(r.medianMs)}${ms(r.p95Ms)}${String(r.runs).padStart(8)}\n`;

function runSuite(suite: BenchSuite): void {
  const library = suite.writes ? copyLibrary(profile) : openLibrary(profile);
  try {
    process.stdout.write(
      `
${suite.name}
  ${"case".padEnd(32)}${"first ms".padStart(9)}${"median".padStart(9)}${"p95".padStart(9)}${"runs".padStart(8)}
`,
    );
    for (const benchCase of suite.cases(library)) {
      process.stdout.write(row(measure(benchCase)));
      if (!showPlans) continue;
      for (const { sql, plan } of queryPlans(library.db, benchCase.run)) {
        process.stdout.write(
          `      ${sql.slice(0, 100).replaceAll(/\s+/g, " ")}…
${plan
  .map(
    (line) => `        ${line}
`,
  )
  .join("")}`,
        );
      }
    }
  } finally {
    closeLibrary(library);
  }
}

const profile = benchProfile();
const cacheKb = process.env.HAKO_BENCH_CACHE_KB;
process.stdout.write(`Library: ${profile.name} (${profile.items} items)${cacheKb ? `, cache ${cacheKb} KB` : ""}
`);
for (const suite of suites) runSuite(suite);
