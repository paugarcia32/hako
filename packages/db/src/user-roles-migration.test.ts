import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, onTestFinished } from "vitest";
import { closeDb, openDb, runMigrations } from "./open-db.js";
import { createUsersRepository } from "./repositories/users-repository.js";
import { migrationsUpTo } from "./testing/migrations-up-to.js";

function setUp() {
  const dir = mkdtempSync(join(tmpdir(), "hako-db-"));
  const db = openDb(join(dir, "hako.db"));
  onTestFinished(() => {
    if (db.$client.open) closeDb(db);
    rmSync(dir, { recursive: true, force: true });
  });
  runMigrations(db, migrationsUpTo("0036_drop_app_settings"));
  return db;
}

describe("migration 0037 (user roles)", () => {
  it("makes the oldest user the admin and every other one a user", () => {
    const db = setUp();
    const insert = db.$client.prepare(
      "INSERT INTO user (id, name, email, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
    );
    insert.run("later", "Later", "later@example.com", 2, 2);
    insert.run("first", "First", "first@example.com", 1, 1);

    runMigrations(db);

    const users = createUsersRepository(db);
    expect(users.list().map((u) => [u.id, u.role, u.banned])).toEqual([
      ["first", "admin", false],
      ["later", "user", false],
    ]);
    expect(users.countActiveAdmins()).toBe(1);
  });

  it("migrates a database without users", () => {
    const db = setUp();

    runMigrations(db);

    expect(createUsersRepository(db).count()).toBe(0);
  });
});
