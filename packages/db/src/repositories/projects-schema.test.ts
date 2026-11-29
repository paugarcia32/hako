import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, onTestFinished } from "vitest";
import { closeDb, openDb, runMigrations } from "../open-db.js";
import { createTestStore } from "../testing/create-test-store.js";
import { createTestDb } from "../testing/index.js";
import { insertTestUser } from "../testing/insert-test-user.js";
import { migrationsUpTo } from "../testing/migrations-up-to.js";

const at = new Date("2026-01-01T00:00:00.000Z");

function project(id: string, name: string, position = 0) {
  return { id, name, color: "neutral", icon: "dot", position, createdAt: at, updatedAt: at };
}

describe("project appearance migration", () => {
  it("orders existing projects by name and gives them the neutral dot", () => {
    const dir = mkdtempSync(join(tmpdir(), "hako-upgrade-"));
    const db = openDb(join(dir, "hako.db"));
    onTestFinished(() => {
      closeDb(db);
      rmSync(dir, { recursive: true, force: true });
    });
    runMigrations(db, migrationsUpTo("0006_trash_and_undo"));
    const insert = db.$client.prepare(
      "INSERT INTO projects (id, name, created_at, updated_at) VALUES (?, ?, 0, 0)",
    );
    insert.run("p1", "zebra");
    insert.run("p2", "Apple");
    insert.run("p3", "mango");

    insertTestUser(db);
    runMigrations(db);

    expect(
      createTestStore(db)
        .projects.list()
        .map((p) => [p.name, p.position, p.color, p.icon]),
    ).toEqual([
      ["Apple", 0, "neutral", "dot"],
      ["mango", 1, "neutral", "dot"],
      ["zebra", 2, "neutral", "dot"],
    ]);
  });
});

describe("projects table", () => {
  it("keeps names unique among live projects only", () => {
    const store = createTestStore(createTestDb().db);
    store.projects.insert(project("p1", "Infra"));
    expect(() => store.projects.insert(project("p2", "INFRA"))).toThrow(/UNIQUE/);

    store.operations.insert({ id: "op", actor: "user", label: "Deleted", createdAt: at }, 0);
    store.trash.insertDeletion({
      id: "d1",
      kind: "project",
      operationId: "op",
      projectId: "p1",
      createdAt: at,
    });
    store.trash.trashProject("p1", "d1", at);
    store.projects.insert(project("p2", "infra"));

    expect(store.projects.findByName("Infra")?.id).toBe("p2");
    expect(store.trash.findProject("p1")).toMatchObject({ deletionId: "d1" });
    expect(store.trash.listDeletions({ limit: 10 }).deletions).toMatchObject([
      { id: "d1", itemCount: 0, project: { id: "p1", name: "Infra" } },
    ]);
    expect(store.trash.deleteEmptyDeletions()).toBe(0);
  });
});
