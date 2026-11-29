import { releaseChoices } from "./bump-version.js";
import { fetchOrigin, releaseBranch, repoProblems, tagExists } from "./git.js";
import type { ReleaseChoice } from "./models/release-choice.js";
import type { ReleaseOptions } from "./models/release-options.js";
import { readVersion, versionedFiles, writeVersion } from "./version-files.js";

async function pickChoice(
  choices: ReleaseChoice[],
  requested: string | undefined,
  ask: ReleaseOptions["ask"],
): Promise<ReleaseChoice> {
  const options = choices.map(
    (choice, index) => `  ${index + 1}) ${choice.kind.padEnd(8)}→ ${choice.version}`,
  );
  const answer = requested ?? (await ask(`Which release?\n${options.join("\n")}\n> `)).trim();
  const picked = choices.find((choice) => choice.kind === answer) ?? choices[Number(answer) - 1];
  if (!picked) {
    throw new Error(
      `"${answer}" is not one of: ${choices.map((choice) => choice.kind).join(", ")}`,
    );
  }
  return picked;
}

export async function release(options: ReleaseOptions): Promise<void> {
  const { root, git, write } = options;
  fetchOrigin(git);
  const problems = repoProblems(git);
  if (problems.length > 0 && !options.dryRun) {
    throw new Error(`Can't release:\n  ${problems.join("\n  ")}`);
  }

  const current = readVersion(root);
  const choices = releaseChoices(current, tagExists(git, `v${current}`));
  const choice = await pickChoice(choices, options.requested, options.ask);
  const tag = `v${choice.version}`;
  if (tagExists(git, tag)) throw new Error(`${tag} is already tagged.`);

  const bumps = choice.version !== current;
  const steps = bumps
    ? [`set version in ${versionedFiles.join(", ")}`, `commit "Release ${tag}" on ${releaseBranch}`]
    : ["keep the version and tag the current commit"];
  steps.push(`tag ${tag}, then push ${releaseBranch} and ${tag} to origin`);
  write(
    `Release ${tag} (${choice.kind}, now ${current}):\n${steps.map((step) => `  - ${step}\n`).join("")}`,
  );

  if (options.dryRun) {
    if (problems.length > 0) throw new Error(`Can't release yet:\n  ${problems.join("\n  ")}`);
    write("Dry run: nothing changed.\n");
    return;
  }

  if (!options.runChecks()) throw new Error("lint, typecheck or tests failed; nothing changed.");

  if (bumps) {
    writeVersion(root, choice.version);
    git(["add", ...versionedFiles]);
    git(["commit", "--quiet", "-m", `Release ${tag}`]);
  }
  git(["tag", "-a", tag, "-m", `Hako ${tag}`]);

  const confirm = (await options.ask(`Push ${releaseBranch} and ${tag} to origin? [y/N] `)).trim();
  if (confirm.toLowerCase() !== "y") {
    write(`Not pushed. Push later with: git push --atomic origin ${releaseBranch} ${tag}\n`);
    return;
  }
  git(["push", "--quiet", "--atomic", "origin", releaseBranch, tag]);
  write(`Pushed ${tag}. GitHub Actions now builds the image and the release.\n`);
}
