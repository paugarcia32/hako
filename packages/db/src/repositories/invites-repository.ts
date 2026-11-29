import { and, desc, eq, gt, isNull } from "drizzle-orm";
import type { Db } from "../models/db.js";
import type { InviteRecord } from "../models/invite-record.js";
import type { InvitesRepository } from "../models/invites-repository.js";
import { user } from "../schema/auth.js";
import { invites } from "../schema/invites.js";
import { insertUserRows } from "./insert-user-rows.js";

const inviteColumns = {
  id: invites.id,
  role: invites.role,
  createdAt: invites.createdAt,
  expiresAt: invites.expiresAt,
  usedAt: invites.usedAt,
  usedByEmail: user.email,
};

function toRecord({
  usedAt,
  usedByEmail,
  ...row
}: {
  id: string;
  role: InviteRecord["role"];
  createdAt: Date;
  expiresAt: Date;
  usedAt: Date | null;
  usedByEmail: string | null;
}): InviteRecord {
  const record: InviteRecord = row;
  if (usedAt !== null) record.usedAt = usedAt;
  if (usedByEmail !== null) record.usedByEmail = usedByEmail;
  return record;
}

class InviteSpent extends Error {}

export function createInvitesRepository(db: Db): InvitesRepository {
  const select = () =>
    db.select(inviteColumns).from(invites).leftJoin(user, eq(user.id, invites.usedBy));

  return {
    insert(invite) {
      db.insert(invites).values(invite).run();
    },

    list(limit) {
      return select()
        .orderBy(desc(invites.createdAt), desc(invites.id))
        .limit(limit)
        .all()
        .map(toRecord);
    },

    findByTokenHash(tokenHash) {
      const row = select().where(eq(invites.tokenHash, tokenHash)).get();
      return row && toRecord(row);
    },

    deleteUnused(id) {
      return (
        db
          .delete(invites)
          .where(and(eq(invites.id, id), isNull(invites.usedAt)))
          .run().changes > 0
      );
    },

    accept(tokenHash, newUser, now) {
      try {
        db.transaction(
          (tx) => {
            insertUserRows(tx, newUser);
            const spent = tx
              .update(invites)
              .set({ usedAt: now, usedBy: newUser.id })
              .where(
                and(
                  eq(invites.tokenHash, tokenHash),
                  isNull(invites.usedAt),
                  gt(invites.expiresAt, now),
                ),
              )
              .run();
            // Rolls the user back: another request spent the invite first, or it expired.
            if (spent.changes === 0) throw new InviteSpent();
          },
          { behavior: "immediate" },
        );
        return true;
      } catch (err) {
        if (err instanceof InviteSpent) return false;
        throw err;
      }
    },
  };
}
