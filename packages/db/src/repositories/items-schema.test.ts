import { describe, expect, it } from "vitest";
import { createTestDb } from "../testing/index.js";

const at = Date.parse("2026-01-01T00:00:00.000Z");

describe("items migration", () => {
  it("rejects two projects whose names differ only by case", () => {
    const { db } = createTestDb();
    const insert = db.$client.prepare(
      "INSERT INTO projects (id, name, created_at, updated_at) VALUES (?, ?, ?, ?)",
    );
    insert.run("p1", "Work", at, at);

    expect(() => insert.run("p2", "WORK", at, at)).toThrow(/UNIQUE/);
  });

  it("rejects two items with the same normalized URL", () => {
    const { db } = createTestDb();
    const insert = db.$client.prepare(
      `INSERT INTO items (id, url, url_normalized, title, type, status, created_by, created_at, updated_at)
       VALUES (?, ?, 'https://a.com/', 't', 'link', 'inbox', 'user', ?, ?)`,
    );
    insert.run("i1", "https://a.com", at, at);

    expect(() => insert.run("i2", "https://A.com", at, at)).toThrow(/UNIQUE/);
  });

  it("nulls the project and cascades item tags on delete", () => {
    const { db } = createTestDb();
    const sql = db.$client;
    sql
      .prepare(
        "INSERT INTO projects (id, name, description, created_at, updated_at) VALUES ('p1', 'Work', NULL, ?, ?)",
      )
      .run(at, at);
    sql
      .prepare(
        "INSERT INTO tags (id, name, name_key, created_by, status, created_at, updated_at) VALUES ('t1', 'a', 'a', 'user', 'confirmed', ?, ?)",
      )
      .run(at, at);
    sql
      .prepare(
        `INSERT INTO items (id, url, url_normalized, title, type, status, project_id, created_by, created_at, updated_at)
         VALUES ('i1', 'https://a.com', 'https://a.com/', 't', 'link', 'inbox', 'p1', 'user', ?, ?)`,
      )
      .run(at, at);
    sql.prepare("INSERT INTO item_tags VALUES ('i1', 't1', ?)").run(at);

    sql.exec("DELETE FROM projects");
    expect(sql.prepare("SELECT project_id FROM items").get()).toEqual({ project_id: null });

    sql.exec("DELETE FROM items");
    expect(sql.prepare("SELECT count(*) AS n FROM item_tags").get()).toEqual({ n: 0 });
  });
});
