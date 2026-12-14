import { mobileAppOrigin } from "@hako/schemas";
import { createHakoClient, type HakoClient } from "@hako/sdk";
import { useQueryClient } from "@tanstack/react-query";
import * as WebBrowser from "expo-web-browser";
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Platform } from "react-native";
import { cookieHeader, mergeSetCookie, oauthState } from "../lib/cookie-jar.js";
import { SignInError } from "../lib/sign-in-error.js";
import type { CookieJar } from "../models/cookie-jar.js";
import type { SessionContextValue } from "../models/session-context-value.js";
import type { SessionStatus } from "../models/session-status.js";
import { authorizationProxyUrl, readOidcCallback } from "./oidc-urls.js";
import { SessionContext } from "./session-context.js";
import { createSessionFetch } from "./session-fetch.js";
import { loadSession, saveSession } from "./session-storage.js";

const oidcCallbackUrl = `${mobileAppOrigin}auth/callback`;

export function SessionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<SessionStatus>("loading");
  const [serverUrl, setServerUrl] = useState<string>();
  const jar = useRef<CookieJar>({});
  const activeServer = useRef<string>(undefined);

  const forget = useCallback(() => {
    jar.current = {};
    activeServer.current = undefined;
    setServerUrl(undefined);
    setStatus("signed-out");
    queryClient.clear();
    void saveSession(undefined);
  }, [queryClient]);

  const clientFor = useCallback(
    (url: string): HakoClient =>
      createHakoClient({
        baseUrl: url,
        auth: { kind: "cookie" },
        fetch: createSessionFetch({
          readJar: () => jar.current,
          writeJar: (next) => {
            jar.current = next;
            if (activeServer.current === url) {
              void saveSession({ serverUrl: url, cookies: next });
            }
          },
          onSignedOut: () => {
            if (activeServer.current === url) forget();
          },
        }),
      }),
    [forget],
  );

  const client = useMemo(
    () => (serverUrl && status === "signed-in" ? clientFor(serverUrl) : undefined),
    [clientFor, serverUrl, status],
  );

  const finishSignIn = useCallback(async (url: string, candidate: HakoClient) => {
    const session = await candidate.auth.session();
    if (!session) throw new SignInError("no_session", "The server didn't open a session");
    activeServer.current = url;
    await saveSession({ serverUrl: url, cookies: jar.current });
    setServerUrl(url);
    setStatus("signed-in");
  }, []);

  useEffect(() => {
    let cancelled = false;
    void loadSession().then((stored) => {
      if (cancelled) return;
      if (!stored || cookieHeader(stored.cookies) === "") {
        setStatus("signed-out");
        return;
      }
      jar.current = stored.cookies;
      activeServer.current = stored.serverUrl;
      setServerUrl(stored.serverUrl);
      setStatus("signed-in");
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo<SessionContextValue>(
    () => ({
      status,
      serverUrl,
      client,
      clientFor,
      async signInWithPassword(url, email, password) {
        jar.current = {};
        const candidate = clientFor(url);
        await candidate.auth.signIn({ email, password });
        await finishSignIn(url, candidate);
      },
      async signInWithOidc(url) {
        jar.current = {};
        const candidate = clientFor(url);
        const authorizationUrl = await candidate.auth.oidcSignInUrl(
          oidcCallbackUrl,
          oidcCallbackUrl,
        );
        if (Platform.OS === "android") WebBrowser.dismissAuthSession();
        const result = await WebBrowser.openAuthSessionAsync(
          authorizationProxyUrl(url, authorizationUrl, oauthState(jar.current)),
          oidcCallbackUrl,
        );
        if (result.type !== "success") return false;
        const callback = readOidcCallback(result.url);
        if (callback.kind === "error") {
          throw new SignInError(callback.code, "Single sign-on didn't finish");
        }
        jar.current = mergeSetCookie(jar.current, callback.setCookie);
        await finishSignIn(url, candidate);
        return true;
      },
      async signOut() {
        try {
          await client?.auth.signOut();
        } finally {
          forget();
        }
      },
      authorizedSource: (uri) => ({ uri, headers: { Cookie: cookieHeader(jar.current) } }),
    }),
    [status, serverUrl, client, clientFor, finishSignIn, forget],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}
