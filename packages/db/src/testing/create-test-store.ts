import type { Db } from "../models/db.js";
import type { Store } from "../models/store.js";
import { createStore } from "../repositories/create-store.js";
import { insertTestUser } from "./insert-test-user.js";

// A store for the library of a test user, created when missing.
export function createTestStore(db: Db, email?: string): Store {
  return createStore(db, { kind: "user", userId: insertTestUser(db, email) });
}
