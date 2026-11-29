import { describe, expect, it } from "vitest";
import {
  apiClient,
  createTestApiKey,
  createTestContainer,
  ownerCredentials,
  signInOwner,
  signUpOwner,
} from "../testing/index.js";
import { createAccountAdmin } from "./account-admin.js";
import { generatePassword } from "./generate-password.js";

const newPassword = "recovered long password";
const ana = { email: "ana@example.com", password: "ana's long passphrase" };

function adminFor(container: ReturnType<typeof createTestContainer>["container"]) {
  return createAccountAdmin({ auth: container.auth, users: container.users });
}

async function withTwoUsers() {
  const test = createTestContainer();
  await signUpOwner(test.app);
  await test.container.users.create({ ...ana, name: "Ana", role: "user" });
  return { ...test, admin: adminFor(test.container) };
}

describe("accountAdmin.resolve", () => {
  it("finds a user by email, and the only user without one", async () => {
    const { app, container } = createTestContainer();
    await signUpOwner(app);
    const admin = adminFor(container);

    expect(admin.resolve().email).toBe(ownerCredentials.email);
    expect(admin.resolve(" Owner@Example.com ").email).toBe(ownerCredentials.email);
  });

  it("asks for an email once there are several users, and fails before setup", async () => {
    const { admin } = await withTwoUsers();
    const empty = adminFor(createTestContainer().container);

    expect(() => admin.resolve()).toThrow(expect.objectContaining({ code: "usage" }));
    expect(() => admin.resolve("nobody@example.com")).toThrow(
      expect.objectContaining({ code: "user_not_found" }),
    );
    expect(() => empty.resolve()).toThrow(expect.objectContaining({ code: "no_account" }));
  });
});

describe("accountAdmin.resetPassword", () => {
  it("sets the new password, signs out every session and keeps the API keys", async () => {
    const { app, container } = createTestContainer();
    const { cookie } = await signUpOwner(app);
    const other = await signInOwner(app);
    const key = await createTestApiKey(app, cookie, "read");
    const admin = adminFor(container);

    await admin.resetPassword(admin.resolve(), newPassword);

    expect((await apiClient(app, cookie).get("/api/me")).status).toBe(401);
    expect((await apiClient(app, other.cookie).get("/api/me")).status).toBe(401);
    expect((await apiClient(app, key.key).get("/api/me")).status).toBe(200);
    await expect(signInOwner(app)).rejects.toThrow("401");
    await expect(
      signInOwner(app, {}, { email: ownerCredentials.email, password: newPassword }),
    ).resolves.toBeDefined();
  });

  it("changes only the named user", async () => {
    const { app, admin } = await withTwoUsers();

    await admin.resetPassword(admin.resolve(ana.email), newPassword);

    await expect(signInOwner(app)).resolves.toBeDefined();
    await expect(signInOwner(app, {}, { ...ana, password: newPassword })).resolves.toBeDefined();
  });

  it("keeps the old password when the sessions cannot be signed out", async () => {
    const { app, container } = createTestContainer();
    const { cookie } = await signUpOwner(app);
    container.db.$client.exec(
      "CREATE TRIGGER keep_sessions BEFORE DELETE ON session BEGIN SELECT RAISE(ABORT, 'boom'); END",
    );
    const admin = adminFor(container);

    await expect(admin.resetPassword(admin.resolve(), newPassword)).rejects.toThrow("boom");

    expect((await apiClient(app, cookie).get("/api/me")).status).toBe(200);
    await expect(signInOwner(app)).resolves.toBeDefined();
  });

  it("accepts a generated password", async () => {
    const { app, container } = createTestContainer();
    await signUpOwner(app);
    const password = generatePassword();
    const admin = adminFor(container);

    await admin.resetPassword(admin.resolve(), password);

    expect(password).toHaveLength(24);
    await expect(
      signInOwner(app, {}, { email: ownerCredentials.email, password }),
    ).resolves.toBeDefined();
  });

  it.each([
    ["too short", "short"],
    ["too long", "x".repeat(129)],
  ])("refuses a password that is %s", async (_name, password) => {
    const { app, container } = createTestContainer();
    await signUpOwner(app);
    const admin = adminFor(container);

    await expect(admin.resetPassword(admin.resolve(), password)).rejects.toMatchObject({
      code: "invalid_password",
    });
    await expect(signInOwner(app)).resolves.toBeDefined();
  });
});

describe("accountAdmin.setRole", () => {
  it("promotes a user, and never demotes the last admin", async () => {
    const { admin } = await withTwoUsers();
    const owner = admin.resolve(ownerCredentials.email);

    expect(() => admin.setRole(owner, "user")).toThrow(
      expect.objectContaining({ code: "last_admin" }),
    );
    expect(admin.setRole(admin.resolve(ana.email), "admin").role).toBe("admin");
    expect(admin.setRole(owner, "user").role).toBe("user");
  });
});

describe("accountAdmin.changeEmail", () => {
  it("changes the email, lowercased, and keeps the sessions", async () => {
    const { app, container } = createTestContainer();
    const { cookie } = await signUpOwner(app);
    const admin = adminFor(container);

    const user = await admin.changeEmail(admin.resolve(), " New@Example.com ");

    expect(user.email).toBe("new@example.com");
    expect((await apiClient(app, cookie).get("/api/me")).status).toBe(200);
    await expect(
      signInOwner(app, {}, { email: "new@example.com", password: ownerCredentials.password }),
    ).resolves.toBeDefined();
  });

  it("refuses an invalid email and another user's email", async () => {
    const { admin } = await withTwoUsers();
    const owner = admin.resolve(ownerCredentials.email);

    await expect(admin.changeEmail(owner, "not an email")).rejects.toMatchObject({
      code: "invalid_email",
    });
    await expect(admin.changeEmail(owner, ana.email)).rejects.toMatchObject({
      code: "email_taken",
    });
  });
});

describe("accountAdmin.listUsers", () => {
  it("lists every user with their role", async () => {
    const { admin } = await withTwoUsers();

    expect(admin.listUsers().map((u) => [u.email, u.role])).toEqual([
      [ownerCredentials.email, "admin"],
      [ana.email, "user"],
    ]);
  });
});
