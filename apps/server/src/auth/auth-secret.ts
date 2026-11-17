import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Config } from "../models/config.js";

const minSecretLength = 32;

export function authSecretPath(dataDir: string): string {
  return join(dataDir, "auth-secret");
}

export function resolveAuthSecret(config: Pick<Config, "authSecret" | "dataDir">): string {
  if (config.authSecret) return config.authSecret;

  const path = authSecretPath(config.dataDir);
  if (existsSync(path)) {
    const stored = readFileSync(path, "utf8").trim();
    if (stored.length < minSecretLength) throw new Error(`Auth secret in ${path} is too short`);
    return stored;
  }

  mkdirSync(config.dataDir, { recursive: true });
  const secret = randomBytes(32).toString("base64url");
  writeFileSync(path, secret, { mode: 0o600, flag: "wx" });
  return secret;
}
