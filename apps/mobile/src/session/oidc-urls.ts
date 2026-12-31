import type { OidcCallback } from "../models/oidc-callback.js";

// The browser has none of the app's cookies, so Better Auth's Expo proxy sets the OAuth state there
// before it sends the browser on to the provider.
export function authorizationProxyUrl(
  serverUrl: string,
  authorizationUrl: string,
  state: string | undefined,
): string {
  const params = new URLSearchParams({ authorizationURL: authorizationUrl });
  if (state) params.set("oauthState", state);
  return `${serverUrl}/api/auth/expo-authorization-proxy?${params}`;
}

// The server sends the browser back to the app with the session's Set-Cookie in `cookie`,
// or a Better Auth error code in `error`.
export function readOidcCallback(url: string): OidcCallback {
  const params = URL.canParse(url) ? new URL(url).searchParams : new URLSearchParams();
  const setCookie = params.get("cookie");
  if (setCookie) return { kind: "session", setCookie };
  return { kind: "error", code: params.get("error") ?? "no_session" };
}
