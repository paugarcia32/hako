import { SessionListResponse } from "@hako/schemas";
import { describe, expect, it } from "vitest";
import type { HakoApp } from "../models/app-env.js";
import {
  apiClient,
  authRequest,
  createTestApiKey,
  createTestContainer,
  ownerCredentials,
  sessionCookie,
  signInOwner,
  signUpOwner,
} from "../testing/index.js";

const firefox = "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0";
const newPassword = "a brand new long password";

function changePassword(cookie: string, body: Record<string, unknown>) {
  return authRequest("/api/auth/change-password", body, { Cookie: cookie });
}

function changeEmail(cookie: string, body: Record<string, unknown>) {
  return authRequest("/api/auth/change-email", body, { Cookie: cookie });
}

async function listSessions(app: HakoApp, cookie: string) {
  const res = await apiClient(app, cookie).get("/api/account/sessions");
  expect(res.status).toBe(200);
  return SessionListResponse.parse(await res.json()).sessions;
}

describe("POST /api/auth/change-password", () => {
  it("replaces the password and keeps the other sessions when asked to", async () => {
    const { app } = createTestContainer();
    const { cookie } = await signUpOwner(app);
    const other = await signInOwner(app);

    const res = await app.request(
      changePassword(cookie, {
        currentPassword: ownerCredentials.password,
        newPassword,
        revokeOtherSessions: false,
      }),
    );
    expect(res.status).toBe(200);

    expect((await apiClient(app, other.cookie).get("/api/me")).status).toBe(200);
    await expect(signInOwner(app)).rejects.toThrow("401");
    await expect(
      signInOwner(app, {}, { email: ownerCredentials.email, password: newPassword }),
    ).resolves.toBeDefined();
  });

  it("signs out the other devices and keeps the caller signed in with a new cookie", async () => {
    const { app } = createTestContainer();
    const { cookie } = await signUpOwner(app);
    const other = await signInOwner(app);
    const key = await createTestApiKey(app, cookie, "read");

    const res = await app.request(
      changePassword(cookie, {
        currentPassword: ownerCredentials.password,
        newPassword,
        revokeOtherSessions: true,
      }),
    );
    expect(res.status).toBe(200);

    expect((await apiClient(app, other.cookie).get("/api/me")).status).toBe(401);
    expect((await apiClient(app, sessionCookie(res)).get("/api/me")).status).toBe(200);
    expect((await apiClient(app, key.key).get("/api/me")).status).toBe(200);
  });

  it("rejects a wrong current password", async () => {
    const { app } = createTestContainer();
    const { cookie } = await signUpOwner(app);

    const res = await app.request(
      changePassword(cookie, {
        currentPassword: "not my password",
        newPassword,
        revokeOtherSessions: false,
      }),
    );

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ code: "INVALID_PASSWORD" });
  });

  it("rejects a new password that is too short", async () => {
    const { app } = createTestContainer();
    const { cookie } = await signUpOwner(app);

    const res = await app.request(
      changePassword(cookie, {
        currentPassword: ownerCredentials.password,
        newPassword: "short",
        revokeOtherSessions: false,
      }),
    );

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ code: "PASSWORD_TOO_SHORT" });
  });

  it("rate limits repeated attempts", async () => {
    const { app } = createTestContainer();
    const { cookie } = await signUpOwner(app);

    const statuses: number[] = [];
    for (let i = 0; i < 4; i++) {
      const res = await app.request(
        changePassword(cookie, {
          currentPassword: "not my password",
          newPassword,
          revokeOtherSessions: false,
        }),
      );
      statuses.push(res.status);
    }

    expect(statuses).toEqual([400, 400, 400, 429]);
  });

  it("logs the change without the passwords", async () => {
    const { app, logs } = createTestContainer({ captureLogs: true });
    const { cookie } = await signUpOwner(app);

    await app.request(
      changePassword(cookie, {
        currentPassword: ownerCredentials.password,
        newPassword,
        revokeOtherSessions: false,
      }),
    );

    expect(logs.some((l) => l.msg === "password changed")).toBe(true);
    const serialized = JSON.stringify(logs);
    expect(serialized).not.toContain(ownerCredentials.password);
    expect(serialized).not.toContain(newPassword);
  });
});

describe("POST /api/auth/change-email", () => {
  it("changes the email when the current password is right", async () => {
    const { app } = createTestContainer();
    const { cookie } = await signUpOwner(app);

    const res = await app.request(
      changeEmail(cookie, {
        newEmail: "New@Example.com",
        currentPassword: ownerCredentials.password,
      }),
    );
    expect(res.status).toBe(200);

    const session = await app.request("/api/auth/get-session", { headers: { Cookie: cookie } });
    expect(await session.json()).toMatchObject({ user: { email: "new@example.com" } });
    await expect(signInOwner(app)).rejects.toThrow("401");
    await expect(
      signInOwner(app, {}, { email: "new@example.com", password: ownerCredentials.password }),
    ).resolves.toBeDefined();
  });

  it.each([
    ["a wrong password", { currentPassword: "not my password" }],
    ["no password", {}],
  ])("refuses %s and keeps the email", async (_name, password) => {
    const { app } = createTestContainer();
    const { cookie } = await signUpOwner(app);

    const res = await app.request(
      changeEmail(cookie, { newEmail: "new@example.com", ...password }),
    );

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ code: "INVALID_PASSWORD" });
    await expect(signInOwner(app)).resolves.toBeDefined();
  });

  it("rejects an invalid email", async () => {
    const { app } = createTestContainer();
    const { cookie } = await signUpOwner(app);

    const res = await app.request(
      changeEmail(cookie, { newEmail: "not an email", currentPassword: ownerCredentials.password }),
    );

    expect(res.status).toBe(400);
  });

  it("logs the change without the email or the password", async () => {
    const { app, logs } = createTestContainer({ captureLogs: true });
    const { cookie } = await signUpOwner(app);

    await app.request(
      changeEmail(cookie, {
        newEmail: "new@example.com",
        currentPassword: ownerCredentials.password,
      }),
    );

    expect(logs.some((l) => l.msg === "email changed")).toBe(true);
    const serialized = JSON.stringify(logs);
    expect(serialized).not.toContain("new@example.com");
    expect(serialized).not.toContain(ownerCredentials.password);
  });
});

describe("/api/account/sessions", () => {
  it("lists the sessions with the current one first and without tokens", async () => {
    const { app, container } = createTestContainer();
    await signUpOwner(app);
    const { cookie } = await signInOwner(app, { "User-Agent": firefox });

    const res = await apiClient(app, cookie).get("/api/account/sessions");
    const text = await res.text();
    const { sessions } = SessionListResponse.parse(JSON.parse(text));

    expect(sessions).toHaveLength(2);
    expect(sessions[0]).toMatchObject({
      current: true,
      device: { browser: "Firefox", os: "Windows" },
    });
    expect(sessions[1]).toMatchObject({ current: false });
    const tokens = container.db.$client.prepare("SELECT token FROM session").pluck().all();
    expect(tokens).toHaveLength(2);
    for (const token of tokens) expect(text).not.toContain(String(token));
    expect(text).not.toContain("token");
  });

  it("works for a session signed in more than a day ago", async () => {
    const { app, container } = createTestContainer();
    const { cookie } = await signUpOwner(app);
    const twoDaysAgo = Date.now() - 2 * 24 * 60 * 60 * 1000;
    container.db.$client.prepare("UPDATE session SET created_at = ?").run(twoDaysAgo);

    expect(await listSessions(app, cookie)).toHaveLength(1);
  });

  it("leaves out expired sessions", async () => {
    const { app, container } = createTestContainer();
    const { cookie } = await signUpOwner(app);
    await signInOwner(app);
    const other = (await listSessions(app, cookie)).find((s) => !s.current);
    container.db.$client
      .prepare("UPDATE session SET expires_at = ? WHERE id = ?")
      .run(Date.now() - 1000, other?.id);

    expect(await listSessions(app, cookie)).toHaveLength(1);
  });

  it("revokes another session so its cookie stops working", async () => {
    const { app } = createTestContainer();
    const { cookie } = await signUpOwner(app);
    const other = await signInOwner(app);
    const target = (await listSessions(app, cookie)).find((s) => !s.current);

    const res = await apiClient(app, cookie).delete(`/api/account/sessions/${target?.id}`);

    expect(res.status).toBe(204);
    expect((await apiClient(app, other.cookie).get("/api/me")).status).toBe(401);
    expect((await apiClient(app, cookie).get("/api/me")).status).toBe(200);
  });

  it("refuses to revoke the current session", async () => {
    const { app } = createTestContainer();
    const { cookie } = await signUpOwner(app);
    const current = (await listSessions(app, cookie))[0];

    const res = await apiClient(app, cookie).delete(`/api/account/sessions/${current?.id}`);

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ error: { code: "cannot_revoke_current_session" } });
  });

  it("answers 404 for an unknown session", async () => {
    const { app } = createTestContainer();
    const { cookie } = await signUpOwner(app);

    const res = await apiClient(app, cookie).delete("/api/account/sessions/missing");

    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({ error: { code: "session_not_found" } });
  });

  it("signs out every other session and keeps the caller", async () => {
    const { app, logs } = createTestContainer({ captureLogs: true });
    const { cookie } = await signUpOwner(app);
    const second = await signInOwner(app);
    const third = await signInOwner(app);

    const res = await apiClient(app, cookie).post("/api/account/sessions/revoke-others", {});

    expect(res.status).toBe(204);
    expect((await apiClient(app, second.cookie).get("/api/me")).status).toBe(401);
    expect((await apiClient(app, third.cookie).get("/api/me")).status).toBe(401);
    expect(await listSessions(app, cookie)).toHaveLength(1);
    expect(logs.find((l) => l.msg === "other sessions revoked")).toMatchObject({ count: 2 });
  });

  it("is for the web session only", async () => {
    const { app } = createTestContainer();
    const { cookie } = await signUpOwner(app);
    const { key } = await createTestApiKey(app, cookie, "reorganize", true);
    const client = apiClient(app, key);

    const responses = [
      await client.get("/api/account/sessions"),
      await client.delete("/api/account/sessions/any"),
      await client.post("/api/account/sessions/revoke-others", {}),
    ];
    expect(responses.map((res) => res.status)).toEqual([403, 403, 403]);

    const viaKey = await app.request(
      authRequest(
        "/api/auth/change-password",
        { currentPassword: ownerCredentials.password, newPassword, revokeOtherSessions: false },
        { Authorization: `Bearer ${key}` },
      ),
    );
    expect(viaKey.status).toBe(401);
  });
});
