const notLinked =
  "This sign-in isn't linked to an account here. Sign in with your password and link it in Settings → Profile, or ask an admin for an account.";

const errorTexts = new Map([
  ["signup_disabled", notLinked],
  ["account_not_linked", notLinked],
  ["access_denied", "The sign-in was cancelled."],
  ["BANNED_USER", "This account is disabled. Ask an admin."],
  ["email_not_found", "Your sign-in provider didn't share an email, and Hako needs one."],
  ["account_already_linked_to_different_user", "Another user of this Hako already uses it."],
]);

// The text for the `error` code Better Auth returns with when single sign-on fails.
export function oidcErrorText(code: string): string {
  return errorTexts.get(code) ?? "Single sign-on failed. Try again.";
}
