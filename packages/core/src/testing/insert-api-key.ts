import type { Db } from "@hako/db";

export function insertApiKey(db: Db, id: string, name: string): void {
  const at = Date.now();
  db.$client
    .prepare(
      "INSERT INTO apikey (id, name, reference_id, key, created_at, updated_at) VALUES (?, ?, 'u', ?, ?, ?)",
    )
    .run(id, name, `hash-${id}`, at, at);
}
