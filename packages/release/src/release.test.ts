import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { ReleaseOptions } from "./models/release-options.js";
import { release } from "./release.js";
import { createReleaseRepo } from "./testing/release-repo.js";
import { readVersion } from "./version-files.js";

function options(
  repo: ReturnType<typeof createReleaseRepo>,
  overrides: Partial<ReleaseOptions> = {},
): ReleaseOptions & { output: string[] } {
  const output: string[] = [];
  return {
    root: repo.root,
    git: repo.git,
    requested: undefined,
    dryRun: false,
    ask: async () => "y",
    runChecks: () => true,
    write: (text) => output.push(text),
    output,
    ...overrides,
  };
}

const remoteTags = (repo: ReturnType<typeof createReleaseRepo>) =>
  repo.git(["ls-remote", "--tags", "origin"]);

describe("release", () => {
  it("bumps, commits, tags and pushes main and the tag", async () => {
    const repo = createReleaseRepo("0.1.0");
    repo.git(["tag", "v0.1.0"]);

    await release(options(repo, { requested: "minor" }));

    expect(readVersion(repo.root)).toBe("0.2.0");
    expect(repo.git(["log", "-1", "--format=%s"])).toBe("Release v0.2.0");
    expect(repo.git(["rev-parse", "origin/main"])).toBe(repo.git(["rev-parse", "HEAD"]));
    expect(remoteTags(repo)).toContain("refs/tags/v0.2.0");
  });

  it("tags the current commit without a new one for an untagged current version", async () => {
    const repo = createReleaseRepo("0.1.0");
    const head = repo.git(["rev-parse", "HEAD"]);

    await release(options(repo, { requested: "current" }));

    expect(repo.git(["rev-parse", "HEAD"])).toBe(head);
    expect(repo.git(["rev-list", "-n", "1", "v0.1.0"])).toBe(head);
    expect(remoteTags(repo)).toContain("refs/tags/v0.1.0");
  });

  it("asks which release when none is given, by number or by name", async () => {
    const repo = createReleaseRepo("0.1.0");
    const answers = ["2", "y"];

    await release(options(repo, { ask: async () => answers.shift() ?? "" }));

    expect(readVersion(repo.root)).toBe("0.1.1");
  });

  it("does not offer current once it is tagged", async () => {
    const repo = createReleaseRepo("0.1.0");
    repo.git(["tag", "v0.1.0"]);

    await expect(release(options(repo, { requested: "current" }))).rejects.toThrow(
      '"current" is not one of: patch, minor, major',
    );
  });

  it("leaves the commit and tag local when the push is not confirmed", async () => {
    const repo = createReleaseRepo("0.1.0");
    const answers = ["patch", "n"];
    const opts = options(repo, { ask: async () => answers.shift() ?? "" });

    await release(opts);

    expect(repo.git(["tag", "--list", "v0.1.1"])).toBe("v0.1.1");
    expect(remoteTags(repo)).toBe("");
    expect(opts.output.join("")).toContain("git push --atomic origin main v0.1.1");
  });

  it("changes nothing when the checks fail", async () => {
    const repo = createReleaseRepo("0.1.0");

    await expect(
      release(options(repo, { requested: "patch", runChecks: () => false })),
    ).rejects.toThrow("nothing changed");
    expect(readVersion(repo.root)).toBe("0.1.0");
    expect(repo.git(["tag", "--list"])).toBe("");
  });

  it("changes nothing on a dry run", async () => {
    const repo = createReleaseRepo("0.1.0");
    const opts = options(repo, { requested: "major", dryRun: true });

    await release(opts);

    expect(opts.output.join("")).toContain("Release v1.0.0");
    expect(readVersion(repo.root)).toBe("0.1.0");
    expect(repo.git(["tag", "--list"])).toBe("");
  });

  it("refuses uncommitted changes", async () => {
    const repo = createReleaseRepo("0.1.0");
    writeFileSync(join(repo.root, "notes.txt"), "wip");

    await expect(release(options(repo, { requested: "patch" }))).rejects.toThrow(
      "uncommitted changes",
    );
  });

  it("refuses another branch", async () => {
    const repo = createReleaseRepo("0.1.0");
    repo.git(["checkout", "--quiet", "-b", "feature"]);

    await expect(release(options(repo, { requested: "patch" }))).rejects.toThrow(
      'You are on "feature"',
    );
  });

  it("refuses when main is behind origin", async () => {
    const repo = createReleaseRepo("0.1.0");
    const other = repo.otherClone();
    other(["commit", "--quiet", "--allow-empty", "-m", "Elsewhere"]);
    other(["push", "--quiet", "origin", "main"]);

    await expect(release(options(repo, { requested: "patch" }))).rejects.toThrow(
      "not the same commit as origin/main",
    );
  });

  it("refuses when main has unpushed commits", async () => {
    const repo = createReleaseRepo("0.1.0");
    repo.git(["commit", "--quiet", "--allow-empty", "-m", "Local only"]);

    await expect(release(options(repo, { requested: "patch" }))).rejects.toThrow(
      "not the same commit as origin/main",
    );
  });

  it("refuses a version someone already tagged on origin", async () => {
    const repo = createReleaseRepo("0.1.0");
    const other = repo.otherClone();
    other(["tag", "v0.1.0"]);
    other(["tag", "v0.1.1"]);
    other(["push", "--quiet", "origin", "--tags"]);

    await expect(release(options(repo, { requested: "patch" }))).rejects.toThrow(
      "v0.1.1 is already tagged",
    );
  });
});
