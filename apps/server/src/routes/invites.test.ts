import {
  CreatedInvite,
  InviteCheckResponse,
  InviteListResponse,
  ItemListResponse,
  SessionResponse,
  SetupStatusResponse,
  SmartViewListResponse,
} from "@hako/schemas";
import { describe, expect, it } from "vitest";
import {
  apiClient,
  authRequest,
  createTestContainer,
  signInOwner,
  signUpOwner,
  testBaseUrl,
} from "../testing/index.js";

const ana = { email: "ana@example.com", name: "Ana", password: "ana's long passphrase" };

async function setUp() {
  const test = createTestContainer();
  const owner = apiClient(test.app, (await signUpOwner(test.app)).cookie);
  const invite = async (role: "admin" | "user" = "user") => {
    const res = await owner.post("/api/admin/invites", { role });
    expect(res.status).toBe(201);
    return CreatedInvite.parse(await res.json());
  };
  const anonymous = apiClient(test.app, "");
  return { ...test, owner, invite, anonymous };
}

describe("an invite link", () => {
  it("tells anyone holding it what it gives, without signing in", async () => {
    const { invite, app } = await setUp();
    const { token } = await invite("admin");

    const res = await app.request(`${testBaseUrl}/api/invites/${token}`);

    expect(res.status).toBe(200);
    expect(InviteCheckResponse.parse(await res.json())).toEqual({
      status: "pending",
      role: "admin",
    });
    expect((await app.request(`${testBaseUrl}/api/invites/nope`)).status).toBe(404);
  });

  it("creates an account with its role and a set-up library, once", async () => {
    const { invite, anonymous, app, owner } = await setUp();
    const { token } = await invite("user");

    const accepted = await anonymous.post(`/api/invites/${token}/accept`, ana);
    const again = await anonymous.post(`/api/invites/${token}/accept`, {
      ...ana,
      email: "bo@example.com",
    });

    expect(accepted.status).toBe(201);
    expect(again.status).toBe(409);
    const theirs = apiClient(app, (await signInOwner(app, {}, ana)).cookie);
    const session = SessionResponse.parse(await (await theirs.get("/api/auth/get-session")).json());
    expect(session?.user.role).toBe("user");
    expect(ItemListResponse.parse(await (await theirs.get("/api/items")).json()).items).toEqual([]);
    const views = SmartViewListResponse.parse(await (await theirs.get("/api/smart-views")).json());
    expect(views.smartViews.length).toBeGreaterThan(0);
    const { invites } = InviteListResponse.parse(
      await (await owner.get("/api/admin/invites")).json(),
    );
    expect(invites).toMatchObject([{ status: "used", usedByEmail: "ana@example.com" }]);
  });

  it("stops working once revoked", async () => {
    const { invite, owner, anonymous } = await setUp();
    const { invite: created, token } = await invite();

    expect((await owner.delete(`/api/admin/invites/${created.id}`)).status).toBe(204);

    expect((await anonymous.post(`/api/invites/${token}/accept`, ana)).status).toBe(404);
  });

  it("is only made by admins", async () => {
    const { owner, app } = await setUp();
    await owner.post("/api/admin/users", { ...ana, role: "user" });
    const user = apiClient(app, (await signInOwner(app, {}, ana)).cookie);

    expect((await user.post("/api/admin/invites", { role: "user" })).status).toBe(403);
    expect((await user.get("/api/admin/invites")).status).toBe(403);
  });
});

describe("a user an admin creates", () => {
  it("gets the default smart views like an account that signed up", async () => {
    const { owner, app } = await setUp();
    await owner.post("/api/admin/users", { ...ana, role: "user" });
    const theirs = apiClient(app, (await signInOwner(app, {}, ana)).cookie);

    const views = SmartViewListResponse.parse(await (await theirs.get("/api/smart-views")).json());

    expect(views.smartViews.length).toBeGreaterThan(0);
  });
});

describe("HAKO_SIGNUPS", () => {
  const signUp = (app: ReturnType<typeof createTestContainer>["app"]) =>
    app.request(authRequest("/api/auth/sign-up/email", ana));

  it("keeps sign-up closed after the first account by default", async () => {
    const { app } = createTestContainer();
    await signUpOwner(app);

    const status = SetupStatusResponse.parse(await (await app.request("/api/setup/status")).json());

    expect(status.signupOpen).toBe(false);
    expect((await signUp(app)).status).toBe(403);
  });

  it("lets anyone create a plain user account when open", async () => {
    const { app } = createTestContainer({ signups: "open" });
    await signUpOwner(app);

    const status = SetupStatusResponse.parse(await (await app.request("/api/setup/status")).json());
    const res = await signUp(app);
    const theirs = apiClient(app, (await signInOwner(app, {}, ana)).cookie);

    expect(status.signupOpen).toBe(true);
    expect(res.status).toBe(200);
    const session = SessionResponse.parse(await (await theirs.get("/api/auth/get-session")).json());
    expect(session?.user.role).toBe("user");
  });
});
