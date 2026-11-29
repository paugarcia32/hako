import type { UserRecord, UserWithStats } from "@hako/db";
import type { UserRole } from "@hako/schemas";

export type AccountAdmin = {
  listUsers(): UserWithStats[];
  // The user with this email, or the only user when no email is given.
  resolve(email?: string): UserRecord;
  resetPassword(user: UserRecord, password: string): Promise<void>;
  setRole(user: UserRecord, role: UserRole): UserRecord;
  changeEmail(user: UserRecord, email: string): Promise<UserRecord>;
};
