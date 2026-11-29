import { createHash, randomBytes } from "node:crypto";

// 256 random bits: an invite link can't be guessed, so its endpoints need no rate limit.
export function newInviteToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashInviteToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
