import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { createGit } from "../git.js";
import type { Git } from "../models/git.js";
import { versionedFiles } from "../version-files.js";

export function packageJson(name: string, version: string): string {
  return `{\n  "name": "${name}",\n  "version": "${version}",\n  "private": true\n}\n`;
}

export function writePackages(root: string, version: string): void {
  for (const file of versionedFiles) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), packageJson(file, version));
  }
}

function cloneOf(origin: string, dir: string): Git {
  execFileSync("git", ["clone", "--quiet", origin, dir], { stdio: "ignore" });
  const git = createGit(dir);
  git(["config", "user.name", "Test"]);
  git(["config", "user.email", "test@example.com"]);
  return git;
}

export function createReleaseRepo(version: string) {
  const base = mkdtempSync(join(tmpdir(), "hako-release-"));
  const origin = join(base, "origin.git");
  execFileSync("git", ["init", "--quiet", "--bare", "-b", "main", origin]);

  const root = join(base, "work");
  const git = cloneOf(origin, root);
  git(["checkout", "--quiet", "-b", "main"]);
  writePackages(root, version);
  git(["add", "."]);
  git(["commit", "--quiet", "-m", "Initial"]);
  git(["push", "--quiet", "origin", "main"]);

  return {
    root,
    git,
    origin,
    otherClone: () => cloneOf(origin, join(base, `other-${Date.now()}`)),
  };
}
