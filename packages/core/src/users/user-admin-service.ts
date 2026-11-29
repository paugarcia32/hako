import type { UserRecord } from "@hako/db";
import { ConflictError, notFound } from "../errors.js";
import type { UserAdminDeps } from "./models/user-admin-deps.js";
import type { UserAdminService } from "./models/user-admin-service.js";
import { purgeUserJob } from "./purge-user-job.js";

function lastAdmin(user: UserRecord): ConflictError {
  return new ConflictError("last_admin", "Hako needs at least one admin who can sign in", {
    userId: user.id,
  });
}

export function createUserAdminService(deps: UserAdminDeps): UserAdminService {
  const { users, now } = deps;

  function get(id: string): UserRecord {
    const user = users.findById(id);
    if (!user || user.deleting) throw notFound("user", id);
    return user;
  }

  // Demoting, banning or deleting this user leaves no admin who can sign in.
  function isLastAdmin(user: UserRecord): boolean {
    return user.role === "admin" && !user.banned && users.countActiveAdmins() <= 1;
  }

  return {
    list() {
      return users.list().filter((user) => !user.deleting);
    },

    get,

    isBanned(id) {
      return users.isBanned(id);
    },

    details(id) {
      const user = users.findWithStats(id);
      if (!user || user.deleting) throw notFound("user", id);
      return user;
    },

    findByEmail(email) {
      const user = users.findByEmail(email);
      if (!user || user.deleting) throw notFound("user", email);
      return user;
    },

    async create({ email, name, password, role }) {
      const normalized = email.trim().toLowerCase();
      if (users.findByEmail(normalized)) {
        throw new ConflictError("email_taken", "Another account already uses this email", {
          email: normalized,
        });
      }
      const passwordHash = await deps.hashPassword(password);
      const id = deps.newId();
      users.insert({
        id,
        email: normalized,
        name: name.trim(),
        role,
        passwordHash,
        createdAt: now(),
      });
      deps.onUserCreated(id);
      return get(id);
    },

    setRole(id, role) {
      const user = get(id);
      if (role !== "admin" && isLastAdmin(user)) throw lastAdmin(user);
      users.setRole(id, role, now());
      return get(id);
    },

    async resetPassword(id, password) {
      const user = get(id);
      users.replacePassword(id, await deps.hashPassword(password), now());
      return user;
    },

    setBanned(id, banned) {
      const user = get(id);
      if (banned && isLastAdmin(user)) throw lastAdmin(user);
      users.setBanned(id, banned, now());
      return get(id);
    },

    delete(id) {
      const user = get(id);
      if (isLastAdmin(user)) throw lastAdmin(user);
      users.markDeleting(id, now());
      deps.enqueueFor(id)(purgeUserJob(id));
    },
  };
}
