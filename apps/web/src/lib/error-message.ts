import { maxPasswordLength, minPasswordLength } from "@hako/schemas";
import { HakoApiError } from "@hako/sdk";
import { exportErrorText } from "./export-text.js";
import { importErrorText } from "./import-text.js";

const codeMessages: Record<string, string> = {
  INVALID_PASSWORD: "The current password is wrong",
  PASSWORD_TOO_SHORT: `The new password needs at least ${minPasswordLength} characters`,
  PASSWORD_TOO_LONG: `The new password can have at most ${maxPasswordLength} characters`,
  cannot_revoke_current_session: "This is the device you are using. Log out instead.",
};

const tooManyAttempts = "Too many attempts. Wait a few seconds and try again.";

export function errorMessage(err: unknown): string {
  if (err instanceof HakoApiError) {
    if (err.status === 429) return tooManyAttempts;
    const mapped = err.code
      ? (codeMessages[err.code] ??
        importErrorText(err.code, err.details) ??
        exportErrorText(err.code))
      : undefined;
    if (mapped) return mapped;
  }
  return err instanceof Error ? err.message : String(err);
}
