import { randomBytes } from "node:crypto";

export function generatePassword(): string {
  return randomBytes(18).toString("base64url");
}
