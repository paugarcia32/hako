import { and, asc, count, eq } from "drizzle-orm";
import type { Db } from "../models/db.js";
import type { UsersRepository } from "../models/users-repository.js";
import { account, session, user } from "../schema/auth.js";

// Better Auth's provider id for email and password accounts.
const credentialProvider = "credential";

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

    replacePassword(userId, passwordHash, now) {
      db.transaction(
        (tx) => {
          tx.update(account)
            .set({ password: passwordHash, updatedAt: now })
            .where(and(eq(account.userId, userId), eq(account.providerId, credentialProvider)))
            .run();
          tx.delete(session).where(eq(session.userId, userId)).run();
        },
        { behavior: "immediate" },
      );
    },
  };
}
