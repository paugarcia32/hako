import { createInvitesRepository, createUsersRepository } from "@hako/db";
import { describe, expect, it } from "vitest";
import { ConflictError, NotFoundError } from "../errors.js";
import { createTestRuntime } from "../testing/index.js";
import { createInviteService, inviteLifetimeMs } from "./invite-service.js";

const ana = { email: "Ana@Example.com", name: "Ana", password: "ana's long passphrase" };

function setUp() {
  const runtime = createTestRuntime();
  const users = createUsersRepository(runtime.db);
  const setUpLibraries: string[] = [];
  const service = createInviteService({
    invites: createInvitesRepository(runtime.db),
    users,
    hashPassword: async (password) => `hash:${password}`,
    onUserCreated: (userId) => setUpLibraries.push(userId),
    now: runtime.now,
    newId: runtime.newId,
  });
  return { ...runtime, users, service, setUpLibraries };
}

describe("invites", () => {
  it("creates a pending invite with a token that is never stored", () => {
    const { service, userId, db } = setUp();

    const { invite, token } = service.create(userId, "user");

    expect(invite).toMatchObject({ role: "user", status: "pending" });
    expect(token.length).toBeGreaterThanOrEqual(43);
    const stored = db.$client.prepare("SELECT token_hash FROM invites").get();
    expect(JSON.stringify(stored)).not.toContain(token);
    expect(service.check(token).id).toBe(invite.id);
  });

  it("creates the account with the invite's role, sets up its library and spends the invite", async () => {
    const { service, userId, users, setUpLibraries } = setUp();
    const { token } = service.create(userId, "admin");

    const created = await service.accept(token, ana);

    expect(created).toMatchObject({ email: "ana@example.com", name: "Ana", role: "admin" });
    expect(setUpLibraries).toEqual([created.id]);
    expect(service.check(token)).toMatchObject({ status: "used", usedByEmail: "ana@example.com" });
    expect(users.count()).toBe(2);
    await expect(service.accept(token, { ...ana, email: "bo@example.com" })).rejects.toMatchObject({
      code: "invite_used",
    });
  });

  it("refuses an expired invite, an unknown token and a taken email, creating nobody", async () => {
    const { service, userId, users, advance } = setUp();
    const { token } = service.create(userId, "user");
    const fresh = service.create(userId, "user").token;

    await expect(service.accept(fresh, { ...ana, email: "owner@example.com" })).rejects.toThrow(
      ConflictError,
    );
    await expect(service.accept("not-a-token", ana)).rejects.toThrow(NotFoundError);
    advance(inviteLifetimeMs);
    await expect(service.accept(token, ana)).rejects.toMatchObject({ code: "invite_expired" });
    expect(users.count()).toBe(1);
    expect(service.check(fresh).status).toBe("expired");
  });

  it("lets only one of two accepts with the same invite create an account", async () => {
    const { service, userId, users } = setUp();
    const { token } = service.create(userId, "user");

    const results = await Promise.allSettled([
      service.accept(token, ana),
      service.accept(token, { ...ana, email: "bo@example.com" }),
    ]);

    expect(results.map((r) => r.status).sort()).toEqual(["fulfilled", "rejected"]);
    expect(users.count()).toBe(2);
  });

  it("revokes only an unused invite", async () => {
    const { service, userId } = setUp();
    const pending = service.create(userId, "user");
    const used = service.create(userId, "user");
    await service.accept(used.token, ana);

    service.revoke(pending.invite.id);

    expect(() => service.check(pending.token)).toThrow(NotFoundError);
    expect(() => service.revoke(used.invite.id)).toThrow(NotFoundError);
    expect(service.list().map((i) => i.status)).toEqual(["used"]);
  });
});
