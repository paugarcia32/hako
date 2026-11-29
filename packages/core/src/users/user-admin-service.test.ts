import { authSchema, createUsersRepository } from "@hako/db";
import { insertTestUser } from "@hako/db/testing";
import type { JobRequest } from "@hako/jobs";
import { describe, expect, it } from "vitest";
import { ConflictError, NotFoundError } from "../errors.js";
import { createItemService } from "../items/item-service.js";
import { createTagService } from "../tags/tag-service.js";
import { createTestRuntime, testJobContext, user } from "../testing/index.js";
import { createTrashService } from "../trash/trash-service.js";
import { createPurgeUserHandler } from "./purge-user-handler.js";
import { purgeUserJobType } from "./purge-user-job.js";
import { createUserAdminService } from "./user-admin-service.js";

function setUp() {
  const runtime = createTestRuntime();
  const users = createUsersRepository(runtime.db);
  const queued: { userId: string; request: JobRequest }[] = [];
  const setUpLibraries: string[] = [];
  const admin = createUserAdminService({
    users,
    hashPassword: async (password) => `hash:${password}`,
    enqueueFor: (userId) => (request) => {
      queued.push({ userId, request });
      return true;
    },
    onUserCreated: (userId) => setUpLibraries.push(userId),
    now: runtime.now,
    newId: runtime.newId,
  });
  users.setRole(runtime.userId, "admin", runtime.now());
  const libraryOf = (userId: string) => {
    const store = runtime.stores.forUser(userId);
    const deps = { ...runtime, store };
    return { store, deps, items: createItemService(deps), tags: createTagService(deps) };
  };
  const insertSession = (userId: string) => {
    const at = runtime.now();
    runtime.db
      .insert(authSchema.session)
      .values({
        id: `s-${userId}`,
        token: `t-${userId}`,
        userId,
        expiresAt: at,
        createdAt: at,
        updatedAt: at,
      })
      .run();
  };
  const sessionCount = (userId: string) =>
    runtime.db.$client.prepare("SELECT count(*) AS n FROM session WHERE user_id = ?").get(userId);
  return {
    ...runtime,
    users,
    admin,
    queued,
    setUpLibraries,
    libraryOf,
    insertSession,
    sessionCount,
  };
}

describe("users admin", () => {
  it("creates a user with a lowercased email and the hashed password, and refuses a taken email", async () => {
    const { admin, db, setUpLibraries } = setUp();

    const created = await admin.create({
      email: " Ana@Example.com ",
      name: " Ana ",
      password: "a long passphrase",
      role: "user",
    });

    expect(created).toMatchObject({ email: "ana@example.com", name: "Ana", role: "user" });
    expect(setUpLibraries).toEqual([created.id]);
    expect(
      db.$client.prepare("SELECT password FROM account WHERE user_id = ?").get(created.id),
    ).toEqual({ password: "hash:a long passphrase" });
    await expect(
      admin.create({
        email: "ANA@example.com",
        name: "Other",
        password: "x".repeat(12),
        role: "user",
      }),
    ).rejects.toThrow(ConflictError);
  });

  it("lists every user with their live item count", async () => {
    const { admin, libraryOf, userId } = setUp();
    const ana = await admin.create({
      email: "ana@example.com",
      name: "Ana",
      password: "p".repeat(12),
      role: "user",
    });
    libraryOf(ana.id).items.create(user, { url: "https://a.example" });
    libraryOf(ana.id).items.create(user, { url: "https://b.example" });

    expect(
      admin
        .list()
        .map((u) => [u.id, u.role, u.itemCount])
        .sort(),
    ).toEqual([
      [ana.id, "user", 2],
      [userId, "admin", 0],
    ]);
  });

  it("never leaves Hako without an admin who can sign in", async () => {
    const { admin, userId } = setUp();

    expect(() => admin.setRole(userId, "user")).toThrow(ConflictError);
    expect(() => admin.setBanned(userId, true)).toThrow(ConflictError);
    expect(() => admin.delete(userId)).toThrow(ConflictError);

    const ana = await admin.create({
      email: "ana@example.com",
      name: "Ana",
      password: "p".repeat(12),
      role: "admin",
    });
    admin.setBanned(ana.id, true);
    expect(() => admin.setRole(userId, "user")).toThrow(ConflictError);

    admin.setBanned(ana.id, false);
    expect(admin.setRole(userId, "user").role).toBe("user");
  });

  it("ends every session of a banned user, and lets them back when unbanned", async () => {
    const { admin, insertSession, sessionCount } = setUp();
    const ana = await admin.create({
      email: "ana@example.com",
      name: "Ana",
      password: "p".repeat(12),
      role: "user",
    });
    insertSession(ana.id);

    expect(admin.setBanned(ana.id, true).banned).toBe(true);
    expect(sessionCount(ana.id)).toEqual({ n: 0 });
    expect(admin.setBanned(ana.id, false).banned).toBe(false);
  });

  it("replaces the password and ends every session", async () => {
    const { admin, db, insertSession, sessionCount } = setUp();
    const ana = await admin.create({
      email: "ana@example.com",
      name: "Ana",
      password: "p".repeat(12),
      role: "user",
    });
    insertSession(ana.id);

    await admin.resetPassword(ana.id, "a new passphrase");

    expect(
      db.$client.prepare("SELECT password FROM account WHERE user_id = ?").get(ana.id),
    ).toEqual({
      password: "hash:a new passphrase",
    });
    expect(sessionCount(ana.id)).toEqual({ n: 0 });
  });

  it("answers not found for a user that doesn't exist", () => {
    const { admin } = setUp();

    expect(() => admin.get("nobody")).toThrow(NotFoundError);
    expect(() => admin.setBanned("nobody", true)).toThrow(NotFoundError);
  });
});

describe("deleting a user", () => {
  it("bans them at once, hides them, and queues the purge in their own library", async () => {
    const { admin, queued, insertSession, sessionCount } = setUp();
    const ana = await admin.create({
      email: "ana@example.com",
      name: "Ana",
      password: "p".repeat(12),
      role: "user",
    });
    insertSession(ana.id);

    admin.delete(ana.id);

    expect(sessionCount(ana.id)).toEqual({ n: 0 });
    expect(admin.list().map((u) => u.id)).not.toContain(ana.id);
    expect(() => admin.setBanned(ana.id, false)).toThrow(NotFoundError);
    expect(queued).toEqual([
      { userId: ana.id, request: expect.objectContaining({ type: purgeUserJobType }) },
    ]);
  });

  it("purges the library in batches and the user, and leaves other libraries alone", async () => {
    const { admin, users, db, libraryOf, userId } = setUp();
    const ana = await admin.create({
      email: "ana@example.com",
      name: "Ana",
      password: "p".repeat(12),
      role: "user",
    });
    const theirs = libraryOf(ana.id);
    const mine = libraryOf(userId);
    for (let i = 0; i < 3; i++) {
      theirs.items.create(user, { url: `https://ana.example/${i}`, tags: ["rust"] });
    }
    const { item } = theirs.items.create(user, { url: "https://ana.example/trashed" });
    createTrashService(theirs.deps).trash(user, [item.id]);
    mine.items.create(user, { url: "https://mine.example", tags: ["rust"] });
    insertTestUser(db, "spare@example.com");
    admin.delete(ana.id);
    const { ctx } = testJobContext();

    await createPurgeUserHandler({ userId: ana.id, users }).run({}, ctx);

    expect(users.findById(ana.id)).toBeUndefined();
    for (const table of ["items", "tags", "operations", "jobs"]) {
      expect(
        db.$client.prepare(`SELECT count(*) AS n FROM ${table} WHERE user_id = ?`).get(ana.id),
        table,
      ).toEqual({ n: 0 });
    }
    expect(db.$client.prepare("SELECT count(*) AS n FROM deletions").get()).toEqual({ n: 0 });
    expect(mine.items.list({}).items.map((i) => i.tags)).toEqual([["rust"]]);
  });
});
