import type { DbExecutor } from "../models/db-executor.js";
import type { NewUser } from "../models/new-user.js";
import { account, user } from "../schema/auth.js";

export const credentialProvider = "credential";

export function insertPasswordAccount(
  tx: DbExecutor,
  userId: string,
  passwordHash: string,
  createdAt: Date,
): void {
  tx.insert(account)
    .values({
      id: userId,
      accountId: userId,
      providerId: credentialProvider,
      userId,
      password: passwordHash,
      createdAt,
      updatedAt: createdAt,
    })
    .run();
}

// The rows a Better Auth email sign-up writes: the user and their password account.
export function insertUserRows(
  tx: DbExecutor,
  { id, email, name, role, passwordHash, createdAt }: NewUser,
): void {
  tx.insert(user)
    .values({ id, email, name, role, emailVerified: false, createdAt, updatedAt: createdAt })
    .run();
  insertPasswordAccount(tx, id, passwordHash, createdAt);
}
