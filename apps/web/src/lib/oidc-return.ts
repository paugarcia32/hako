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

// Better Auth comes back with `?error=<code>` when single sign-on fails.
export function oidcErrorIn(search: string): string | undefined {
  const code = new URLSearchParams(search).get("error");
  if (!code) return undefined;
  return errorTexts.get(code) ?? "Single sign-on failed. Try again.";
}

// The page to come back to, without the error of an earlier attempt.
export function oidcReturnUrl(href: string): string {
  const url = new URL(href);
  url.searchParams.delete("error");
  url.searchParams.delete("error_description");
  return url.href;
}
