import type { Db } from "../models/db.js";
import { user } from "../schema/auth.js";

export function insertTestUser(db: Db, email = "owner@example.com"): string {
  const id = `user-${email}`;
  db.insert(user).values({ id, name: email, email }).onConflictDoNothing().run();
  return id;
}
