import { asc, count } from "drizzle-orm";
import type { Db } from "../models/db.js";
import type { UsersRepository } from "../models/users-repository.js";
import { user } from "../schema/auth.js";

export function createUsersRepository(db: Db): UsersRepository {
  return {
    count() {
      return db.select({ n: count() }).from(user).get()?.n ?? 0;
    },

    findOwner() {
      return db
        .select({ id: user.id, email: user.email })
        .from(user)
        .orderBy(asc(user.createdAt))
        .limit(1)
        .get();
    },
  };
}
