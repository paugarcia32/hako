import { mobileAppOrigin } from "@hako/schemas";
import { cookieHeader, mergeSetCookie } from "../lib/cookie-jar.js";
import type { SessionFetchOptions } from "../models/session-fetch-options.js";

// The SDK's fetch for the app: native apps have no Origin and no shared cookie store, so this sends
// the session cookie itself and names the app in `expo-origin` for Better Auth's origin check.
export function createSessionFetch(options: SessionFetchOptions): typeof fetch {
  const send: typeof fetch = options.fetch ?? ((input, init) => globalThis.fetch(input, init));

  return async (input, init = {}) => {
    const headers = new Headers(init.headers);
    const cookie = cookieHeader(options.readJar());
    if (cookie) headers.set("Cookie", cookie);
    headers.set("expo-origin", mobileAppOrigin);

    const res = await send(input, { ...init, headers, credentials: "omit" });

    const setCookie = res.headers.get("set-cookie");
    if (setCookie) options.writeJar(mergeSetCookie(options.readJar(), setCookie));
    if (res.status === 401 && cookie) options.onSignedOut();
    return res;
  };
}
