import { describe, expect, it } from "vitest";
import { createTestDb, insertTestUser } from "./testing/index.js";

function setUp() {
  const { db } = createTestDb();
  const admin = insertTestUser(db, "admin@example.com");
  const guest = insertTestUser(db, "guest@example.com");
  const insert = (id: string, role: string, usedBy: string | null, usedAt: number | null) =>
    db.$client
      .prepare(
        `INSERT INTO invites (id, token_hash, role, created_by, created_at, expires_at, used_at, used_by)
         VALUES (?, ?, ?, ?, 0, 1, ?, ?)`,
      )
      .run(id, `hash-${id}`, role, admin, usedAt, usedBy);
  return { db, admin, guest, insert };
}

describe("migration 0038 (invites)", () => {
  it("accepts only known roles and a user only with the time they used it", () => {
    const { insert, guest } = setUp();

    expect(() => insert("a", "owner", null, null)).toThrow(/CHECK/);
    expect(() => insert("b", "user", guest, null)).toThrow(/CHECK/);
    expect(() => insert("c", "user", guest, 5)).not.toThrow();
  });

  it("keeps a used invite when its account goes, and drops the invites of a deleted admin", () => {
    const { db, insert, guest, admin } = setUp();
    insert("used", "user", guest, 5);
    insert("open", "user", null, null);

    db.$client.prepare("DELETE FROM user WHERE id = ?").run(guest);
    expect(
      db.$client.prepare("SELECT id, used_by, used_at FROM invites WHERE id = 'used'").get(),
    ).toEqual({
      id: "used",
      used_by: null,
      used_at: 5,
    });

    db.$client.prepare("DELETE FROM user WHERE id = ?").run(admin);
    expect(db.$client.prepare("SELECT count(*) AS n FROM invites").get()).toEqual({ n: 0 });
  });
});
