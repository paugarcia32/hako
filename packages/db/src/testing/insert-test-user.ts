import type { Db } from "../models/db.js";

// Plain SQL with the columns of migration 0001, so migration tests can call it on older schemas.
export function insertTestUser(db: Db, email = "owner@example.com"): string {
  const id = `user-${email}`;
  const now = Date.now();
  db.$client
    .prepare(
      "INSERT INTO user (id, name, email, created_at, updated_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT DO NOTHING",
    )
    .run(id, email, email, now, now);
  return id;
}
