import { createServer } from "node:net";
import {
  AuthorizationUrlResponse,
  oidcProviderId,
  SessionResponse,
  SmartViewListResponse,
} from "@hako/schemas";
import { describe, expect, it, onTestFinished } from "vitest";
import { resolveAuthSecret } from "../auth/auth-secret.js";
import { createAuth } from "../auth/create-auth.js";
import type { HakoApp } from "../models/app-env.js";
import type { SignupMode } from "../models/config.js";
import type { FakeOidcPerson } from "../models/fake-oidc-provider.js";
import {
  apiClient,
  authRequest,
  createTestContainer,
  ownerCredentials,
  sessionCookie,
  signInOwner,
  signUpOwner,
  startFakeOidcProvider,
  testBaseUrl,
  testOidcClient,
} from "../testing/index.js";

const ana: FakeOidcPerson = { sub: "ana-1", email: "ana@example.com", name: "Ana" };
const homeUrl = `${testBaseUrl}/all`;
const failedUrl = `${testBaseUrl}/`;

async function setUp(signups: SignupMode = "closed") {
  const provider = await startFakeOidcProvider();
  const test = createTestContainer({
    captureLogs: true,
    oidc: { ...testOidcClient, issuer: provider.issuer, signups },
  });
  const { app, container } = test;

  // Follows the browser: from Hako's answer to the provider and back to the callback.
  async function comeBack(start: Response, person: FakeOidcPerson, cookie = "") {
    expect(start.status).toBe(200);
    const { url } = AuthorizationUrlResponse.parse(await start.json());
    const state = start.headers.getSetCookie().map((c) => c.split(";")[0]);
    const query = provider.approve(url, person);
    const res = await app.request(`${testBaseUrl}/api/auth/callback/${oidcProviderId}?${query}`, {
      headers: { Cookie: [...state, cookie].filter(Boolean).join("; ") },
    });
    expect(res.status).toBe(302);
    return { res, location: new URL(res.headers.get("Location") ?? "", testBaseUrl) };
  }

  const startSignIn = () =>
    app.request(
      authRequest("/api/auth/sign-in/social", {
        provider: oidcProviderId,
        callbackURL: homeUrl,
        errorCallbackURL: failedUrl,
        disableRedirect: true,
      }),
    );
  const startLink = (cookie: string, currentPassword?: string) =>
    app.request(
      authRequest(
        "/api/auth/link-social",
        {
          provider: oidcProviderId,
          callbackURL: homeUrl,
          errorCallbackURL: failedUrl,
          disableRedirect: true,
          currentPassword,
        },
        { Cookie: cookie },
      ),
    );

  return {
    ...test,
    provider,
    startSignIn,
    startLink,
    signIn: async (person: FakeOidcPerson) => comeBack(await startSignIn(), person),
    link: async (cookie: string, person: FakeOidcPerson) =>
      comeBack(await startLink(cookie, ownerCredentials.password), person, cookie),
    countUsers: () => container.db.$client.prepare("SELECT count(*) AS n FROM user").get(),
    storedTokens: () =>
      container.db.$client
        .prepare(
          `SELECT DISTINCT access_token, refresh_token, id_token, access_token_expires_at
           FROM account WHERE provider_id = ?`,
        )
        .all(oidcProviderId),
  };
}

async function sessionUser(app: HakoApp, cookie: string) {
  const res = await apiClient(app, cookie).get("/api/auth/get-session");
  return SessionResponse.parse(await res.json())?.user;
}

describe("single sign-on", () => {
  it("is announced only when a provider is configured", async () => {
    const { app } = await setUp();
    const plain = createTestContainer();

    expect(await (await app.request("/api/setup/status")).json()).toMatchObject({
      oidcName: "Pocket ID",
    });
    expect(await (await plain.app.request("/api/setup/status")).json()).not.toHaveProperty(
      "oidcName",
    );
    const start = await plain.app.request(
      authRequest("/api/auth/sign-in/social", { provider: oidcProviderId, callbackURL: homeUrl }),
    );
    expect(start.status).toBe(404);
  });

  it("creates a plain user with a library when sign-ups are open, and finds it again", async () => {
    const { app, signIn, countUsers } = await setUp("open");
    await signUpOwner(app);

    const first = await signIn(ana);
    expect(first.location.href).toBe(homeUrl);
    const cookie = sessionCookie(first.res);
    const user = await sessionUser(app, cookie);
    expect(user).toMatchObject({ email: ana.email, role: "user" });
    const views = await (await apiClient(app, cookie).get("/api/smart-views")).json();
    expect(SmartViewListResponse.parse(views).smartViews).not.toHaveLength(0);

    const again = await signIn({ ...ana, email: "ana.new@example.com" });
    expect((await sessionUser(app, sessionCookie(again.res)))?.id).toBe(user?.id);
    expect(countUsers()).toEqual({ n: 2 });
  });

  it("refuses strangers when sign-ups are closed", async () => {
    const { app, logs, signIn, countUsers } = await setUp();
    await signUpOwner(app);

    const { res, location } = await signIn(ana);

    expect(location.searchParams.get("error")).toBe("signup_disabled");
    expect(() => sessionCookie(res)).toThrow();
    expect(countUsers()).toEqual({ n: 1 });
    expect(logs.find((l) => l.msg === "single sign-on failed")).toMatchObject({
      code: "signup_disabled",
    });
  });

  it("never creates the first account, which would be the admin", async () => {
    const { signIn, countUsers } = await setUp("open");

    const { location } = await signIn(ana);

    expect(location.searchParams.get("error")).toBe("SETUP_REQUIRED");
    expect(countUsers()).toEqual({ n: 0 });
  });

  it("does not open password sign-up", async () => {
    const { app } = await setUp("open");
    await signUpOwner(app);

    await expect(
      signUpOwner(app, { email: "eve@example.com", password: "a long password" }),
    ).rejects.toThrow("403");
  });

  it("does not take over an account that has the same email", async () => {
    const { app, signIn } = await setUp("open");
    await signUpOwner(app);

    const { res, location } = await signIn({ ...ana, email: ownerCredentials.email });

    expect(location.searchParams.get("error")).toBe("account_not_linked");
    expect(() => sessionCookie(res)).toThrow();
  });

  it("refuses a banned user", async () => {
    const { app, container, signIn } = await setUp("open");
    await signUpOwner(app);
    await signIn(ana);
    container.users.setBanned(container.users.findByEmail(ana.email).id, true);

    const { res, location } = await signIn(ana);

    expect(location.searchParams.get("error")).toBe("BANNED_USER");
    expect(() => sessionCookie(res)).toThrow();
  });

  it("refuses an ID token made for another sign-in", async () => {
    const { app, provider, signIn } = await setUp("open");
    await signUpOwner(app);
    provider.breakNonce();

    const { res, location } = await signIn(ana);

    expect(location.searchParams.has("error")).toBe(true);
    expect(() => sessionCookie(res)).toThrow();
  });

  it("sends a callback that Hako didn't start back to the app", async () => {
    const { app } = await setUp("open");

    const res = await app.request(`${testBaseUrl}/api/auth/callback/oidc?code=x&state=forged`);

    expect(res.status).toBe(302);
    expect(res.headers.get("Location")).toMatch(/^http:\/\/localhost:3000\/?\?error=/);
  });

  it("keeps password sign-in while the provider is down, and recovers when it is back", async () => {
    const provider = await startFakeOidcProvider();
    provider.setAvailable(false);
    const { app } = createTestContainer({
      oidc: { ...testOidcClient, issuer: provider.issuer, signups: "open" },
    });
    await signUpOwner(app);
    await expect(signInOwner(app)).resolves.toBeDefined();
    const start = () =>
      app.request(
        authRequest("/api/auth/sign-in/social", {
          provider: oidcProviderId,
          callbackURL: homeUrl,
          disableRedirect: true,
        }),
      );

    expect((await start()).status).toBe(404);
    provider.setAvailable(true);
    expect((await start()).status).toBe(200);
  });

  it("starts without waiting for a provider that never answers", async () => {
    const silent = createServer();
    await new Promise<void>((resolve) => silent.listen(0, "127.0.0.1", resolve));
    onTestFinished(() => void silent.close());
    const address = silent.address();
    const port = typeof address === "object" ? address?.port : undefined;
    const { app } = createTestContainer({
      oidc: { ...testOidcClient, issuer: `http://127.0.0.1:${port}`, signups: "closed" },
    });

    await signUpOwner(app);
    await expect(signInOwner(app)).resolves.toBeDefined();
  });

  it("finishes a sign-in that began before a restart", async () => {
    const { app, container, provider, startSignIn } = await setUp("open");
    await signUpOwner(app);
    const start = await startSignIn();
    const { url } = AuthorizationUrlResponse.parse(await start.json());
    const restarted = createAuth({
      ...container,
      secret: resolveAuthSecret(container.config),
      onUserCreated() {},
    });

    const res = await restarted.handler(
      new Request(
        `${testBaseUrl}/api/auth/callback/${oidcProviderId}?${provider.approve(url, ana)}`,
        { headers: { Cookie: start.headers.getSetCookie().join("; ") } },
      ),
    );

    expect(res.headers.get("Location")).toBe(homeUrl);
  });

  it("refuses an ID token sent by the browser, before checking it", async () => {
    const { app } = await setUp("open");
    const { cookie } = await signUpOwner(app);
    const body = {
      provider: oidcProviderId,
      idToken: { token: "stolen" },
      currentPassword: ownerCredentials.password,
    };

    for (const path of ["/api/auth/sign-in/social", "/api/auth/link-social"]) {
      const res = await app.request(authRequest(path, body, { Cookie: cookie }));
      expect(res.status).toBe(400);
      expect(await res.json()).toMatchObject({ code: "ID_TOKEN_NOT_SUPPORTED" });
    }
  });

  it("keeps none of the provider's tokens", async () => {
    const { app, signIn, storedTokens } = await setUp("open");
    await signUpOwner(app);
    const none = [
      { access_token: null, refresh_token: null, id_token: null, access_token_expires_at: null },
    ];

    await signIn(ana);
    expect(storedTokens()).toEqual(none);
    await signIn(ana);
    expect(storedTokens()).toEqual(none);
  });

  it("leaves every other way to create a user behind HAKO_SIGNUPS", async () => {
    const { app, container, countUsers } = await setUp("open");
    await signUpOwner(app);

    await expect(
      container.auth.api.createUser({ body: { email: "eve@example.com", name: "Eve" } }),
    ).rejects.toMatchObject({ body: { code: "SIGN_UP_CLOSED" } });
    expect(countUsers()).toEqual({ n: 1 });
  });

  it("signs out of Hako only", async () => {
    const { app, signIn } = await setUp("open");
    await signUpOwner(app);
    const { res } = await signIn(ana);
    const cookie = sessionCookie(res);

    const out = await app.request(authRequest("/api/auth/sign-out", {}, { Cookie: cookie }));

    expect(out.headers.get("Location")).toBeNull();
    expect(await sessionUser(app, cookie)).toBeUndefined();
  });

  it("logs no token, code or secret", async () => {
    const { app, logs, signIn } = await setUp("open");
    await signUpOwner(app);
    await signIn(ana);

    expect(logs.some((l) => l.msg === "single sign-on succeeded")).toBe(true);
    const serialized = JSON.stringify(logs);
    expect(serialized).not.toContain(testOidcClient.clientSecret);
    expect(serialized).not.toContain("code=");
    expect(serialized).not.toContain("eyJ");
  });
});

describe("linking an account", () => {
  it("lets the owner in with either method, and still change the email", async () => {
    const { app, link, signIn } = await setUp();
    const { cookie } = await signUpOwner(app);
    const methods = async () =>
      (await apiClient(app, cookie).get("/api/account/sign-in-methods")).json();
    expect(await methods()).toEqual({ password: true, oidc: false });

    expect((await link(cookie, ana)).location.href).toBe(homeUrl);

    expect(await methods()).toEqual({ password: true, oidc: true });
    const { res } = await signIn({ ...ana, email: ownerCredentials.email });
    const viaOidc = sessionCookie(res);
    expect(await sessionUser(app, viaOidc)).toMatchObject({
      email: ownerCredentials.email,
      role: "admin",
    });
    const changed = await app.request(
      authRequest(
        "/api/auth/change-email",
        { newEmail: "new@example.com", currentPassword: ownerCredentials.password },
        { Cookie: viaOidc },
      ),
    );
    expect(changed.status).toBe(200);
    expect((await sessionUser(app, viaOidc))?.email).toBe("new@example.com");
  });

  it("asks for the current password and limits the attempts", async () => {
    const { app, startLink } = await setUp();
    const { cookie } = await signUpOwner(app);

    expect((await startLink(cookie)).status).toBe(400);
    const wrong = await startLink(cookie, "not my password");
    expect(await wrong.json()).toMatchObject({ code: "INVALID_PASSWORD" });
    expect((await startLink(cookie, "not my password")).status).toBe(400);
    expect((await startLink(cookie, "not my password")).status).toBe(429);
  });

  it("links again when the provider was replaced", async () => {
    const { app, link, signIn } = await setUp();
    const { cookie } = await signUpOwner(app);
    await link(cookie, ana);

    expect((await link(cookie, { ...ana, sub: "ana-2" })).location.href).toBe(homeUrl);

    const { res } = await signIn({ ...ana, sub: "ana-2" });
    expect((await sessionUser(app, sessionCookie(res)))?.email).toBe(ownerCredentials.email);
  });

  it("refuses an identity that another user already has", async () => {
    const { app, link, signIn } = await setUp("open");
    const { cookie } = await signUpOwner(app);
    await signIn(ana);

    const { location } = await link(cookie, ana);

    expect(location.searchParams.get("error")).toBe("account_already_linked_to_different_user");
  });

  it("lets an admin give a password to a user who only has single sign-on", async () => {
    const { app, container, signIn } = await setUp("open");
    await signUpOwner(app);
    const { res } = await signIn(ana);
    const methods = await apiClient(app, sessionCookie(res)).get("/api/account/sign-in-methods");
    expect(await methods.json()).toEqual({ password: false, oidc: true });

    const password = "a password from the admin";
    await container.users.resetPassword(container.users.findByEmail(ana.email).id, password);

    await expect(signInOwner(app, {}, { email: ana.email, password })).resolves.toBeDefined();
  });

  it("shows the sign-in methods only to a signed-in user", async () => {
    const { app } = await setUp();

    expect((await app.request("/api/account/sign-in-methods")).status).toBe(401);
  });
});
