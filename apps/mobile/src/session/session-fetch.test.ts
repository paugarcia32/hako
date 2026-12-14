import { describe, expect, it } from "vitest";
import type { CookieJar } from "../models/cookie-jar.js";
import { createSessionFetch } from "./session-fetch.js";

function setUp(jar: CookieJar, answer: Response) {
  const state = { jar, signedOut: false, sent: new Headers(), credentials: "" };
  const sessionFetch = createSessionFetch({
    readJar: () => state.jar,
    writeJar: (next) => {
      state.jar = next;
    },
    onSignedOut: () => {
      state.signedOut = true;
    },
    fetch: async (_input, init) => {
      state.sent = new Headers(init?.headers);
      state.credentials = String(init?.credentials);
      return answer;
    },
  });
  return { state, sessionFetch };
}

describe("createSessionFetch", () => {
  it("sends the stored cookies and names the app as the origin", async () => {
    const { state, sessionFetch } = setUp({ a: { value: "1" } }, new Response("{}"));
    await sessionFetch("https://hako.test/api/me", { headers: { Accept: "application/json" } });
    expect(state.sent.get("Cookie")).toBe("a=1");
    expect(state.sent.get("expo-origin")).toBe("hako://");
    expect(state.sent.get("Accept")).toBe("application/json");
    expect(state.credentials).toBe("omit");
  });

  it("keeps the cookies the server sets", async () => {
    const answer = new Response("{}", {
      headers: { "Set-Cookie": "better-auth.session_token=t; Path=/; HttpOnly" },
    });
    const { state, sessionFetch } = setUp({}, answer);
    await sessionFetch("https://hako.test/api/auth/sign-in/email", { method: "POST" });
    expect(state.jar).toEqual({ "better-auth.session_token": { value: "t" } });
  });

  it("signs out when the server refuses a session it was sent", async () => {
    const { state, sessionFetch } = setUp({ a: { value: "1" } }, new Response("", { status: 401 }));
    await sessionFetch("https://hako.test/api/items");
    expect(state.signedOut).toBe(true);
  });

  it("doesn't sign out on a 401 it got without a session, like a wrong password", async () => {
    const { state, sessionFetch } = setUp({}, new Response("", { status: 401 }));
    await sessionFetch("https://hako.test/api/auth/sign-in/email", { method: "POST" });
    expect(state.signedOut).toBe(false);
  });
});
