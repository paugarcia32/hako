import type { Db } from "@hako/db";
import { insertTestUser } from "@hako/db/testing";

// The key belongs to the test user's library unless another user is given.
export function insertApiKey(db: Db, id: string, name: string, userId = insertTestUser(db)): void {
  const at = Date.now();
  db.$client
    .prepare(
      "INSERT INTO apikey (id, name, reference_id, key, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
    )
    .run(id, name, userId, `hash-${id}`, at, at);
}
