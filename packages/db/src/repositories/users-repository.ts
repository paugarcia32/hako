import { and, asc, count, eq, exists, inArray, isNull, or, sql } from "drizzle-orm";
import type { Db } from "../models/db.js";
import type { DbExecutor } from "../models/db-executor.js";
import type { UserRecord } from "../models/user-record.js";
import type { UserRole } from "../models/user-role.js";
import type { UserWithStats } from "../models/user-with-stats.js";
import type { UsersRepository } from "../models/users-repository.js";
import { account, apikey, session, user } from "../schema/auth.js";
import { activityLog, deletions, items, operations, projects } from "../schema/items.js";

const credentialProvider = "credential";
// Stored as Better Auth's ban reason, which Hako doesn't otherwise use.
const deletingReason = "deleting";
const adminRole: UserRole = "admin";

const userColumns = {
  id: user.id,
  email: user.email,
  name: user.name,
  role: user.role,
  banned: user.banned,
  banReason: user.banReason,
  createdAt: user.createdAt,
};

type UserRow = {
  id: string;
  email: string;
  name: string;
  role: string | null;
  banned: boolean | null;
  banReason: string | null;
  createdAt: Date;
};

function toRecord(row: UserRow): UserRecord {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    // Better Auth leaves the column nullable; anything but "admin" is a plain user.
    role: row.role === adminRole ? "admin" : "user",
    banned: row.banned === true,
    deleting: row.banned === true && row.banReason === deletingReason,
    createdAt: row.createdAt,
  };
}

const notBanned = or(isNull(user.banned), eq(user.banned, false));

export function createUsersRepository(db: Db): UsersRepository {
  function inTransaction(work: (tx: DbExecutor) => void) {
    db.transaction(work, { behavior: "immediate" });
  }

  function selectWithStats() {
    // Spelled out: drizzle leaves `${user.id}` unqualified inside a select, which would mean the subquery's own `id`.
    const itemCount = sql<number>`(
      SELECT count(*) FROM items WHERE items.user_id = "user".id AND items.deleted_at IS NULL
    )`;
    const lastActiveAt = sql<number | null>`(
      SELECT max(session.updated_at) FROM session WHERE session.user_id = "user".id
    )`;
    return db.select({ ...userColumns, itemCount, lastActiveAt }).from(user);
  }

  function withStats({
    itemCount,
    lastActiveAt,
    ...row
  }: UserRow & { itemCount: number; lastActiveAt: number | null }): UserWithStats {
    const record = { ...toRecord(row), itemCount };
    return lastActiveAt === null ? record : { ...record, lastActiveAt: new Date(lastActiveAt) };
  }

  function operationsOf(userId: string) {
    return db.select({ id: operations.id }).from(operations).where(eq(operations.userId, userId));
  }

  return {
    count() {
      return db.select({ n: count() }).from(user).get()?.n ?? 0;
    },

    listIds() {
      return db
        .select({ id: user.id })
        .from(user)
        .orderBy(asc(user.createdAt), asc(user.id))
        .all()
        .map((row) => row.id);
    },

    findOwner() {
      return db
        .select({ id: user.id, email: user.email })
        .from(user)
        .orderBy(asc(user.createdAt))
        .limit(1)
        .get();
    },

    list() {
      return selectWithStats().orderBy(asc(user.createdAt), asc(user.id)).all().map(withStats);
    },

    findWithStats(id) {
      const row = selectWithStats().where(eq(user.id, id)).get();
      return row && withStats(row);
    },

    findById(id) {
      const row = db.select(userColumns).from(user).where(eq(user.id, id)).get();
      return row && toRecord(row);
    },

    findByEmail(email) {
      const row = db
        .select(userColumns)
        .from(user)
        .where(sql`lower(${user.email}) = lower(${email})`)
        .get();
      return row && toRecord(row);
    },

    countActiveAdmins() {
      return (
        db
          .select({ n: count() })
          .from(user)
          .where(and(eq(user.role, adminRole), notBanned))
          .get()?.n ?? 0
      );
    },

    isBanned(id) {
      return (
        db.select({ banned: user.banned }).from(user).where(eq(user.id, id)).get()?.banned === true
      );
    },

    insert({ id, email, name, role, passwordHash, createdAt }) {
      inTransaction((tx) => {
        tx.insert(user)
          .values({ id, email, name, role, emailVerified: false, createdAt, updatedAt: createdAt })
          .run();
        tx.insert(account)
          .values({
            id,
            accountId: id,
            providerId: credentialProvider,
            userId: id,
            password: passwordHash,
            createdAt,
            updatedAt: createdAt,
          })
          .run();
      });
    },

    setRole(id, role, now) {
      db.update(user).set({ role, updatedAt: now }).where(eq(user.id, id)).run();
    },

    setBanned(id, banned, now) {
      inTransaction((tx) => {
        tx.update(user)
          .set({ banned, banReason: null, banExpires: null, updatedAt: now })
          .where(eq(user.id, id))
          .run();
        if (banned) tx.delete(session).where(eq(session.userId, id)).run();
      });
    },

    markDeleting(id, now) {
      inTransaction((tx) => {
        tx.update(user)
          .set({ banned: true, banReason: deletingReason, banExpires: null, updatedAt: now })
          .where(eq(user.id, id))
          .run();
        tx.delete(session).where(eq(session.userId, id)).run();
      });
    },

    replacePassword(userId, passwordHash, now) {
      inTransaction((tx) => {
        tx.update(account)
          .set({ password: passwordHash, updatedAt: now })
          .where(and(eq(account.userId, userId), eq(account.providerId, credentialProvider)))
          .run();
        tx.delete(session).where(eq(session.userId, userId)).run();
      });
    },

    purgeItems(userId, limit) {
      const batch = db
        .select({ id: items.id })
        .from(items)
        .where(eq(items.userId, userId))
        .limit(limit);
      return db.delete(items).where(inArray(items.id, batch)).run().changes;
    },

    purgeActivity(userId, limit) {
      const ownOperation = exists(
        db
          .select({ one: sql`1` })
          .from(operations)
          .where(and(eq(operations.id, activityLog.operationId), eq(operations.userId, userId))),
      );
      const batch = db
        .select({ id: activityLog.id })
        .from(activityLog)
        .where(ownOperation)
        .limit(limit);
      return db.delete(activityLog).where(inArray(activityLog.id, batch)).run().changes;
    },

    // `deletions` and `activity_log` have no owner column and point at `operations` with NO ACTION,
    // so they go first, after what points at them; the user row cascades to the rest.
    purgeUser(userId) {
      inTransaction((tx) => {
        tx.delete(items).where(eq(items.userId, userId)).run();
        tx.delete(projects).where(eq(projects.userId, userId)).run();
        tx.delete(deletions)
          .where(inArray(deletions.operationId, operationsOf(userId)))
          .run();
        tx.delete(activityLog)
          .where(inArray(activityLog.operationId, operationsOf(userId)))
          .run();
        tx.delete(apikey).where(eq(apikey.referenceId, userId)).run();
        tx.delete(user).where(eq(user.id, userId)).run();
      });
    },
  };
}
