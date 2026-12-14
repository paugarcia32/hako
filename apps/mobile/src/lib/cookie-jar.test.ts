import { describe, expect, it } from "vitest";
import { cookieHeader, mergeSetCookie, oauthState } from "./cookie-jar.js";

const now = Date.parse("2026-12-14T12:00:00Z");

describe("mergeSetCookie", () => {
  it("keeps every cookie of a folded header, with commas inside Expires", () => {
    const jar = mergeSetCookie(
      {},
      "better-auth.session_token=abc.def; Path=/; HttpOnly; Expires=Mon, 21 Dec 2026 12:00:00 GMT, better-auth.session_data=xyz; Max-Age=300",
      now,
    );
    expect(jar).toEqual({
      "better-auth.session_token": {
        value: "abc.def",
        expiresAt: Date.parse("2026-12-21T12:00:00Z"),
      },
      "better-auth.session_data": { value: "xyz", expiresAt: now + 300_000 },
    });
  });

  it("replaces a cookie with the same name and drops one the server expires", () => {
    const jar = { a: { value: "1" }, b: { value: "2" } };
    const next = mergeSetCookie(jar, "a=3; Path=/, b=; Max-Age=0", now);
    expect(next).toEqual({ a: { value: "3" } });
  });
});

describe("cookieHeader", () => {
  it("sends only the cookies that haven't expired", () => {
    const header = cookieHeader(
      {
        a: { value: "1" },
        b: { value: "2", expiresAt: now - 1 },
        c: { value: "3", expiresAt: now + 1 },
      },
      now,
    );
    expect(header).toBe("a=1; c=3");
  });
});

describe("oauthState", () => {
  it("finds the state whatever the cookie prefix", () => {
    expect(oauthState({ "__Secure-better-auth.oauth_state": { value: "s" } })).toBe("s");
    expect(oauthState({ "better-auth.session_token": { value: "t" } })).toBeUndefined();
  });
});
