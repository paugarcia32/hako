import { execFileSync } from "node:child_process";
import type { Git } from "./models/git.js";

export function createGit(cwd: string): Git {
  return (args) =>
    execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
}

export const releaseBranch = "main";

export function fetchOrigin(git: Git): void {
  git(["fetch", "--quiet", "--tags", "origin", releaseBranch]);
}

export function repoProblems(git: Git): string[] {
  const problems: string[] = [];
  const branch = git(["rev-parse", "--abbrev-ref", "HEAD"]);
  if (branch !== releaseBranch)
    problems.push(`You are on "${branch}"; releases are cut from main.`);
  if (git(["status", "--porcelain"]) !== "")
    problems.push("The working tree has uncommitted changes.");
  const local = git(["rev-parse", "HEAD"]);
  const remote = git(["rev-parse", `origin/${releaseBranch}`]);
  if (local !== remote)
    problems.push("main is not the same commit as origin/main (pull or push first).");
  return problems;
}

export function tagExists(git: Git, tag: string): boolean {
  return git(["tag", "--list", tag]) !== "";
}
