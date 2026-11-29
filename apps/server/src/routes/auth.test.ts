import { describe, expect, it } from "vitest";
import {
  authRequest,
  createTestContainer,
  ownerCredentials,
  sessionCookie,
  signUpOwner,
} from "../testing/index.js";

const signIn = (password: string, headers: Record<string, string> = {}) =>
  authRequest("/api/auth/sign-in/email", { email: ownerCredentials.email, password }, headers);

describe("first-run setup", () => {
  it("needs setup until the account exists, then closes sign-up on the server", async () => {
    const { app, container } = createTestContainer();

    const before = await app.request("/api/setup/status");
    expect(await before.json()).toEqual({ needsSetup: true, signupOpen: false });

    await signUpOwner(app);

    const after = await app.request("/api/setup/status");
    expect(await after.json()).toEqual({ needsSetup: false, signupOpen: false });

    const second = await app.request(
      authRequest("/api/auth/sign-up/email", {
        name: "intruder",
        email: "intruder@example.com",
        password: "another long password",
      }),
    );
    expect(second.status).toBe(403);
    expect(await second.json()).toMatchObject({ code: "SIGN_UP_CLOSED" });
    expect(container.db.$client.prepare("SELECT count(*) AS n FROM user").get()).toEqual({ n: 1 });
  });
});

describe("login", () => {
  it("rejects a wrong password", async () => {
    const { app } = createTestContainer();
    await signUpOwner(app);

    const res = await app.request(signIn("wrong password"));

    expect(res.status).toBe(401);
  });

  it("rate limits repeated attempts", async () => {
    const { app } = createTestContainer();
    await signUpOwner(app);

    const statuses: number[] = [];
    for (let i = 0; i < 4; i++) statuses.push((await app.request(signIn("wrong password"))).status);

    expect(statuses).toEqual([401, 401, 401, 429]);
  });

  it("logs in with the right password and logs out", async () => {
    const { app } = createTestContainer();
    await signUpOwner(app);

    const login = await app.request(signIn(ownerCredentials.password));
    expect(login.status).toBe(200);
    const cookie = sessionCookie(login);

    const authed = await app.request("/api/api-keys", { headers: { Cookie: cookie } });
    expect(authed.status).toBe(200);

    const logout = await app.request(authRequest("/api/auth/sign-out", {}, { Cookie: cookie }));
    expect(logout.status).toBe(200);

    const afterLogout = await app.request("/api/api-keys", { headers: { Cookie: cookie } });
    expect(afterLogout.status).toBe(401);
  });

  it("logs success and failure with the request ID and never the password", async () => {
    const { app, logs } = createTestContainer({ captureLogs: true });
    await signUpOwner(app);

    await app.request(signIn("wrong password", { "X-Request-Id": "req-bad" }));
    await app.request(signIn(ownerCredentials.password, { "X-Request-Id": "req-ok" }));

    expect(logs.find((l) => l.msg === "login failed")).toMatchObject({
      requestId: "req-bad",
      status: 401,
    });
    expect(logs.find((l) => l.msg === "login succeeded")).toMatchObject({ requestId: "req-ok" });
    const serialized = JSON.stringify(logs);
    expect(serialized).not.toContain("wrong password");
    expect(serialized).not.toContain(ownerCredentials.password);
    expect(serialized).not.toContain("session_token");
  });

  it("does not let the client pick its rate-limit bucket through the IP header", async () => {
    const { app } = createTestContainer();
    await signUpOwner(app);

    const statuses: number[] = [];
    for (let i = 0; i < 4; i++) {
      const spoofed = authRequest(
        "/api/auth/sign-in/email",
        { email: ownerCredentials.email, password: "wrong password" },
        { "X-Hako-Client-Ip": `10.0.0.${i}` },
      );
      statuses.push((await app.request(spoofed)).status);
    }

    expect(statuses.at(-1)).toBe(429);
  });
});

describe("Better Auth logs", () => {
  it("go through the Hako logger", async () => {
    const { app, logs } = createTestContainer({ captureLogs: true });
    await signUpOwner(app);

    await app.request(
      authRequest("/api/auth/sign-in/email", {
        email: ownerCredentials.email,
        password: "wrong password",
      }),
    );

    expect(logs.some((l) => l.component === "better-auth")).toBe(true);
  });
});
