import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, onTestFinished } from "vitest";
import { authSecretPath, resolveAuthSecret } from "./auth-secret.js";

function tempDataDir() {
  const dir = mkdtempSync(join(tmpdir(), "hako-secret-"));
  onTestFinished(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

describe("resolveAuthSecret", () => {
  it("uses HAKO_AUTH_SECRET when it is set, without touching /data", () => {
    const dataDir = tempDataDir();

    expect(resolveAuthSecret({ dataDir, authSecret: "s".repeat(32) })).toBe("s".repeat(32));
    expect(() => statSync(authSecretPath(dataDir))).toThrow();
  });

  it("generates a secret on first start and reuses it afterwards", () => {
    const dataDir = tempDataDir();

    const first = resolveAuthSecret({ dataDir });
    const second = resolveAuthSecret({ dataDir });

    expect(first.length).toBeGreaterThanOrEqual(32);
    expect(second).toBe(first);
    expect(readFileSync(authSecretPath(dataDir), "utf8")).toBe(first);
  });

  it("refuses a stored secret that is too short", () => {
    const dataDir = tempDataDir();
    writeFileSync(authSecretPath(dataDir), "short");

    expect(() => resolveAuthSecret({ dataDir })).toThrow(/too short/);
  });
});
