import { expect, it } from "vitest";
import { createTestDb, insertTestUser } from "./testing/index.js";

it("migration 0039 keeps each identity of a provider in one account", () => {
  const { db } = createTestDb();
  const ana = insertTestUser(db, "ana@example.com");
  const eve = insertTestUser(db, "eve@example.com");
  const link = (id: string, provider: string, identity: string, userId: string) =>
    db.$client
      .prepare(
        `INSERT INTO account (id, provider_id, account_id, user_id, created_at, updated_at)
         VALUES (?, ?, ?, ?, 0, 0)`,
      )
      .run(id, provider, identity, userId);

  link("a", "oidc", "sub-1", ana);

  expect(() => link("b", "oidc", "sub-1", eve)).toThrow(/UNIQUE/);
  expect(() => link("c", "oidc", "sub-2", ana)).not.toThrow();
  expect(() => link("d", "other", "sub-1", eve)).not.toThrow();
});
