import { describe, expect, it } from "vitest";
import { authorizationProxyUrl, readOidcCallback } from "./oidc-urls.js";

describe("authorizationProxyUrl", () => {
  it("passes the provider's URL, and the OAuth state when there is one", () => {
    const url = new URL(
      authorizationProxyUrl("https://hako.test", "https://id.test/authorize?state=x&a=1", "s"),
    );
    expect(url.pathname).toBe("/api/auth/expo-authorization-proxy");
    expect(url.searchParams.get("authorizationURL")).toBe("https://id.test/authorize?state=x&a=1");
    expect(url.searchParams.get("oauthState")).toBe("s");
  });

  it("leaves the state out when the server keeps it", () => {
    const url = new URL(authorizationProxyUrl("https://hako.test", "https://id.test/a", undefined));
    expect(url.searchParams.has("oauthState")).toBe(false);
  });
});

describe("readOidcCallback", () => {
  it("reads the session cookie the server handed over", () => {
    const cookie = encodeURIComponent("better-auth.session_token=t; Path=/");
    expect(readOidcCallback(`hako://auth/callback?cookie=${cookie}`)).toEqual({
      kind: "session",
      setCookie: "better-auth.session_token=t; Path=/",
    });
  });

  it("reads the error code of a failed sign-in", () => {
    expect(readOidcCallback("hako://auth/callback?error=signup_disabled")).toEqual({
      kind: "error",
      code: "signup_disabled",
    });
    expect(readOidcCallback("hako://auth/callback")).toEqual({ kind: "error", code: "no_session" });
  });
});
