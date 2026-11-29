import type { ReleaseChoice } from "./models/release-choice.js";
import type { ReleaseKind } from "./models/release-kind.js";

const releaseVersion = /^(\d+)\.(\d+)\.(\d+)$/;

export function nextVersion(current: string, kind: ReleaseKind): string {
  const match = releaseVersion.exec(current);
  if (!match) throw new Error(`"${current}" is not a release version (expected X.Y.Z)`);
  const [major = 0, minor = 0, patch = 0] = match.slice(1).map(Number);
  switch (kind) {
    case "current":
      return current;
    case "patch":
      return `${major}.${minor}.${patch + 1}`;
    case "minor":
      return `${major}.${minor + 1}.0`;
    case "major":
      return `${major + 1}.0.0`;
  }
}

export function releaseChoices(current: string, currentTagged: boolean): ReleaseChoice[] {
  const kinds: ReleaseKind[] = currentTagged
    ? ["patch", "minor", "major"]
    : ["current", "patch", "minor", "major"];
  return kinds.map((kind) => ({ kind, version: nextVersion(current, kind) }));
}
