import { ValidationError } from "@hako/core/errors";
import { createUsersRepository } from "@hako/db";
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

function adminFor(container: ReturnType<typeof createTestContainer>["container"]) {
  return createAccountAdmin({ auth: container.auth, users: createUsersRepository(container.db) });
}

describe("accountAdmin.resetPassword", () => {
  it("sets the new password, signs out every session and keeps the API keys", async () => {
    const { app, container } = createTestContainer();
    const { cookie } = await signUpOwner(app);
    const other = await signInOwner(app);
    const key = await createTestApiKey(app, cookie, "read");

    await adminFor(container).resetPassword(newPassword);

    expect((await apiClient(app, cookie).get("/api/me")).status).toBe(401);
    expect((await apiClient(app, other.cookie).get("/api/me")).status).toBe(401);
    expect((await apiClient(app, key.key).get("/api/me")).status).toBe(200);
    await expect(signInOwner(app)).rejects.toThrow("401");
    await expect(
      signInOwner(app, {}, { email: ownerCredentials.email, password: newPassword }),
    ).resolves.toBeDefined();
  });

  it("keeps the old password when the sessions cannot be signed out", async () => {
    const { app, container } = createTestContainer();
    const { cookie } = await signUpOwner(app);
    container.db.$client.exec(
      "CREATE TRIGGER keep_sessions BEFORE DELETE ON session BEGIN SELECT RAISE(ABORT, 'boom'); END",
    );

    await expect(adminFor(container).resetPassword(newPassword)).rejects.toThrow("boom");

    expect((await apiClient(app, cookie).get("/api/me")).status).toBe(200);
    await expect(signInOwner(app)).resolves.toBeDefined();
  });

  it("accepts a generated password", async () => {
    const { app, container } = createTestContainer();
    await signUpOwner(app);
    const password = generatePassword();

    await adminFor(container).resetPassword(password);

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

    await expect(adminFor(container).resetPassword(password)).rejects.toMatchObject({
      code: "invalid_password",
    });
    await expect(signInOwner(app)).resolves.toBeDefined();
  });

  it("fails before setup", async () => {
    const { container } = createTestContainer();

    const result = adminFor(container).resetPassword(newPassword);

    await expect(result).rejects.toBeInstanceOf(ValidationError);
    await expect(result).rejects.toMatchObject({ code: "no_account" });
  });
});

describe("accountAdmin.changeEmail", () => {
  it("changes the email, lowercased, and keeps the sessions", async () => {
    const { app, container } = createTestContainer();
    const { cookie } = await signUpOwner(app);

    const owner = await adminFor(container).changeEmail(" New@Example.com ");

    expect(owner.email).toBe("new@example.com");
    expect((await apiClient(app, cookie).get("/api/me")).status).toBe(200);
    await expect(
      signInOwner(app, {}, { email: "new@example.com", password: ownerCredentials.password }),
    ).resolves.toBeDefined();
  });

  it("refuses an invalid email", async () => {
    const { app, container } = createTestContainer();
    await signUpOwner(app);

    await expect(adminFor(container).changeEmail("not an email")).rejects.toMatchObject({
      code: "invalid_email",
    });
  });
});

describe("accountAdmin.owner", () => {
  it("returns the account email, or undefined before setup", async () => {
    const { app, container } = createTestContainer();
    expect(adminFor(container).owner()).toBeUndefined();

    await signUpOwner(app);

    expect(adminFor(container).owner()).toMatchObject({ email: ownerCredentials.email });
  });
});
