import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { packageJson, writePackages } from "./testing/release-repo.js";
import { readVersion, versionedFiles, writeVersion } from "./version-files.js";

function tempRoot(): string {
  return mkdtempSync(join(tmpdir(), "hako-versions-"));
}

describe("writeVersion", () => {
  it("sets the version in every versioned package.json and keeps the rest of the file", () => {
    const root = tempRoot();
    writePackages(root, "0.1.0");

    writeVersion(root, "0.2.0");

    for (const file of versionedFiles) {
      expect(readFileSync(join(root, file), "utf8")).toBe(packageJson(file, "0.2.0"));
    }
    expect(readVersion(root)).toBe("0.2.0");
  });

  it("refuses a package.json without a version", () => {
    const root = tempRoot();
    writePackages(root, "0.1.0");
    writeFileSync(join(root, "apps/web/package.json"), '{ "name": "web" }\n');

    expect(() => writeVersion(root, "0.2.0")).toThrow(
      'apps/web/package.json has no "version" field',
    );
    expect(readVersion(root)).toBe("0.1.0");
  });
});
