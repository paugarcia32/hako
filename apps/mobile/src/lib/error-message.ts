import { HakoApiError, HakoNetworkError } from "@hako/sdk";
import { oidcErrorText } from "@hako/ui/format";
import { SignInError } from "./sign-in-error.js";

const apiCodes: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "The email or the password is wrong.",
};

export function errorMessage(err: unknown): string {
  if (err instanceof HakoNetworkError) {
    return "Hako can't reach the server. Check the address and your connection.";
  }
  if (err instanceof HakoApiError) {
    if (err.status === 429) return "Too many attempts. Wait a few seconds and try again.";
    return (err.code && apiCodes[err.code]) || err.message;
  }
  if (err instanceof SignInError) return oidcErrorText(err.code);
  return err instanceof Error ? err.message : String(err);
}
