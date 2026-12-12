import type { NewUser } from "./new-user.js";
import type { Owner } from "./owner.js";
import type { UserRecord } from "./user-record.js";
import type { UserRole } from "./user-role.js";
import type { UserWithStats } from "./user-with-stats.js";

export type UsersRepository = {
  count(): number;
  listIds(): string[];
  findOwner(): Owner | undefined;
  list(): UserWithStats[];
  findWithStats(id: string): UserWithStats | undefined;
  findById(id: string): UserRecord | undefined;
  findByEmail(email: string): UserRecord | undefined;
  // Admins who can still sign in.
  countActiveAdmins(): number;
  isBanned(id: string): boolean;
  // The user and their password account, in one transaction.
  insert(user: NewUser): void;
  setRole(id: string, role: UserRole, now: Date): void;
  // A ban also ends every session of the user, in the same transaction.
  setBanned(id: string, banned: boolean, now: Date): void;
  // Bans the user for good, until `purgeUser`; ends every session too.
  markDeleting(id: string, now: Date): void;
  // Also gives a password to a user who only had single sign-on.
  replacePassword(userId: string, passwordHash: string, now: Date): void;
  // Deletes up to `limit` of the user's items (with everything they own); returns how many.
  purgeItems(userId: string, limit: number): number;
  // Deletes up to `limit` of the user's activity rows; returns how many.
  purgeActivity(userId: string, limit: number): number;
  // Deletes the rest of the library, the user's API keys and the user.
  purgeUser(userId: string): void;
};
