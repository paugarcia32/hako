import { describe, expect, it } from "vitest";
import { nextVersion, releaseChoices } from "./bump-version.js";

describe("nextVersion", () => {
  it.each([
    ["0.1.0", "patch", "0.1.1"],
    ["0.1.9", "patch", "0.1.10"],
    ["0.1.3", "minor", "0.2.0"],
    ["0.4.2", "major", "1.0.0"],
    ["1.2.3", "major", "2.0.0"],
    ["1.2.3", "current", "1.2.3"],
  ] as const)("%s + %s → %s", (current, kind, expected) => {
    expect(nextVersion(current, kind)).toBe(expected);
  });

  it.each(["1.2", "v1.2.3", "1.2.3-beta.1", ""])("rejects %j", (current) => {
    expect(() => nextVersion(current, "patch")).toThrow("is not a release version");
  });
});

describe("releaseChoices", () => {
  it("offers the current version while it has no tag", () => {
    expect(releaseChoices("0.1.0", false).map((choice) => choice.version)).toEqual([
      "0.1.0",
      "0.1.1",
      "0.2.0",
      "1.0.0",
    ]);
  });

  it("only offers bumps once the current version is tagged", () => {
    expect(releaseChoices("0.1.0", true).map((choice) => choice.kind)).toEqual([
      "patch",
      "minor",
      "major",
    ]);
  });
});
