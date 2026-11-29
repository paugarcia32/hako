import { AdminUser, AdminUserListResponse, ItemListResponse, SessionResponse } from "@hako/schemas";
import { describe, expect, it } from "vitest";
import {
  apiClient,
  authRequest,
  createTestApiKey,
  createTestContainer,
  signInOwner,
  signUpOwner,
} from "../testing/index.js";

const ana = { email: "ana@example.com", password: "ana's long passphrase" };

async function setUp() {
  const test = createTestContainer();
  const { cookie } = await signUpOwner(test.app);
  const owner = apiClient(test.app, cookie);
  const addUser = async (role: "admin" | "user" = "user", credentials = ana) => {
    const res = await owner.post("/api/admin/users", { ...credentials, name: "Ana", role });
    expect(res.status).toBe(201);
    return AdminUser.parse(await res.json());
  };
  const signIn = (credentials = ana) =>
    test.app.request(authRequest("/api/auth/sign-in/email", credentials));
  return { ...test, cookie, owner, addUser, signIn };
}

describe("the first account", () => {
  it("is the instance's admin", async () => {
    const { owner } = await setUp();

    const session = SessionResponse.parse(await (await owner.get("/api/auth/get-session")).json());
    const { users } = AdminUserListResponse.parse(
      await (await owner.get("/api/admin/users")).json(),
    );

    expect(session?.user.role).toBe("admin");
    expect(users).toMatchObject([{ email: "owner@example.com", role: "admin", banned: false }]);
  });
});

describe("POST /api/admin/users", () => {
  it("creates a user who signs in to an empty library of their own", async () => {
    const { owner, addUser, app } = await setUp();
    await owner.post("/api/items", { url: "https://owner.example" });

    const created = await addUser();
    const { cookie } = await signInOwner(app, {}, ana);
    const theirs = apiClient(app, cookie);

    expect(created).toMatchObject({ email: "ana@example.com", role: "user", itemCount: 0 });
    const items = ItemListResponse.parse(await (await theirs.get("/api/items")).json());
    expect(items.items).toEqual([]);
  });

  it("refuses a taken email and a short password", async () => {
    const { owner, addUser } = await setUp();
    await addUser();

    const taken = await owner.post("/api/admin/users", { ...ana, name: "Again", role: "user" });
    const short = await owner.post("/api/admin/users", {
      email: "bo@example.com",
      name: "Bo",
      password: "short",
      role: "user",
    });

    expect(taken.status).toBe(409);
    expect(short.status).toBe(400);
  });
});

describe("who may administer", () => {
  it("refuses users and API keys, even an admin's", async () => {
    const { app, cookie, addUser } = await setUp();
    await addUser();
    const user = apiClient(app, (await signInOwner(app, {}, ana)).cookie);
    const key = apiClient(app, (await createTestApiKey(app, cookie, "reorganize", true)).key);

    expect((await user.get("/api/admin/users")).status).toBe(403);
    expect((await key.get("/api/admin/users")).status).toBe(403);
  });

  it("lets a promoted user administer, and never demotes the last admin", async () => {
    const { owner, addUser, app } = await setUp();
    const created = await addUser();
    const { users } = AdminUserListResponse.parse(
      await (await owner.get("/api/admin/users")).json(),
    );
    const ownerId = users.find((u) => u.role === "admin")?.id ?? "";

    expect((await owner.patch(`/api/admin/users/${ownerId}`, { role: "user" })).status).toBe(409);
    await owner.patch(`/api/admin/users/${created.id}`, { role: "admin" });
    const promoted = apiClient(app, (await signInOwner(app, {}, ana)).cookie);

    expect((await promoted.get("/api/admin/users")).status).toBe(200);
    expect((await promoted.patch(`/api/admin/users/${ownerId}`, { role: "user" })).status).toBe(
      200,
    );
  });
});

describe("banning", () => {
  it("signs the user out, refuses their sign-in and API keys, and lets them back when lifted", async () => {
    const { owner, addUser, app, signIn } = await setUp();
    const created = await addUser();
    const { cookie } = await signInOwner(app, {}, ana);
    const theirs = apiClient(app, cookie);
    const key = apiClient(app, (await createTestApiKey(app, cookie, "read")).key);

    const banned = AdminUser.parse(
      await (await owner.patch(`/api/admin/users/${created.id}`, { banned: true })).json(),
    );

    expect(banned.banned).toBe(true);
    expect((await theirs.get("/api/items")).status).toBe(401);
    expect((await signIn()).status).toBe(403);
    expect((await key.get("/api/items")).status).toBe(401);

    await owner.patch(`/api/admin/users/${created.id}`, { banned: false });

    expect((await signIn()).status).toBe(200);
    expect((await key.get("/api/items")).status).toBe(200);
  });
});

describe("resetting a password", () => {
  it("replaces it and signs the user out", async () => {
    const { owner, addUser, app, signIn } = await setUp();
    const created = await addUser();
    const theirs = apiClient(app, (await signInOwner(app, {}, ana)).cookie);

    const res = await owner.post(`/api/admin/users/${created.id}/password`, {
      password: "a brand new passphrase",
    });

    expect(res.status).toBe(204);
    expect((await theirs.get("/api/items")).status).toBe(401);
    expect((await signIn()).status).toBe(401);
    expect((await signIn({ ...ana, password: "a brand new passphrase" })).status).toBe(200);
  });
});

describe("DELETE /api/admin/users/:id", () => {
  it("removes the user at once and their library in the background", async () => {
    const { owner, addUser, app, container, signIn } = await setUp();
    const created = await addUser();
    const theirs = apiClient(app, (await signInOwner(app, {}, ana)).cookie);
    await theirs.post("/api/items", { url: "https://ana.example" });

    const res = await owner.delete(`/api/admin/users/${created.id}`);

    expect(res.status).toBe(202);
    expect((await theirs.get("/api/items")).status).toBe(401);
    expect((await signIn()).status).toBe(403);
    const listed = AdminUserListResponse.parse(await (await owner.get("/api/admin/users")).json());
    expect(listed.users.map((u) => u.email)).toEqual(["owner@example.com"]);

    await container.jobs.runDue();

    const left = container.db.$client
      .prepare(
        "SELECT (SELECT count(*) FROM user WHERE id = ?) AS users, (SELECT count(*) FROM items WHERE user_id = ?) AS items",
      )
      .get(created.id, created.id);
    expect(left).toEqual({ users: 0, items: 0 });
    expect((await owner.delete(`/api/admin/users/${created.id}`)).status).toBe(404);
  });
});

describe("Better Auth endpoints over HTTP", () => {
  it("answers 404 for the ones Hako doesn't use, like the admin plugin's", async () => {
    const { owner } = await setUp();

    const listUsers = await owner.get("/api/auth/admin/list-users");
    const setRole = await owner.post("/api/auth/admin/set-role", { userId: "x", role: "admin" });
    const sessions = await owner.get("/api/auth/list-sessions");

    expect([listUsers.status, setRole.status, sessions.status]).toEqual([404, 404, 404]);
  });
});
