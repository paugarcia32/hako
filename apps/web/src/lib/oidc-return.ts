import { oidcErrorText } from "@hako/ui/format";

// Better Auth comes back with `?error=<code>` when single sign-on fails.
export function oidcErrorIn(search: string): string | undefined {
  const code = new URLSearchParams(search).get("error");
  if (!code) return undefined;
  return oidcErrorText(code);
}

// The page to come back to, without the error of an earlier attempt.
export function oidcReturnUrl(href: string): string {
  const url = new URL(href);
  url.searchParams.delete("error");
  url.searchParams.delete("error_description");
  return url.href;
}
