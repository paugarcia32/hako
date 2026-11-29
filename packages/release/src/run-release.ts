import { spawnSync } from "node:child_process";
import { createInterface } from "node:readline/promises";
import { createGit } from "./git.js";
import { release } from "./release.js";

const args = process.argv.slice(2);
const root = createGit(process.cwd())(["rev-parse", "--show-toplevel"]);
const prompt = createInterface({ input: process.stdin, output: process.stdout });

function runChecks(): boolean {
  return ["lint", "typecheck", "test"].every(
    (script) =>
      spawnSync("pnpm", [script], {
        cwd: root,
        stdio: "inherit",
        shell: process.platform === "win32",
      }).status === 0,
  );
}

try {
  await release({
    root,
    git: createGit(root),
    requested: args.find((arg) => !arg.startsWith("--")),
    dryRun: args.includes("--dry-run"),
    ask: (question) => prompt.question(question),
    runChecks,
    write: (text) => process.stdout.write(text),
  });
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
} finally {
  prompt.close();
}
