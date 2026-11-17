import type { Db } from "../models/db.js";
import { user } from "../schema/auth.js";

export function insertTestUser(db: Db, email = "owner@example.com"): void {
  db.insert(user)
    .values({ id: `user-${email}`, name: email, email })
    .run();
}
