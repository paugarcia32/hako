import type { UserRecord, UserRole, UserWithStats } from "@hako/db";
import type { NewUserInput } from "./new-user-input.js";

export type UserAdminService = {
  list(): UserWithStats[];
  get(id: string): UserRecord;
  details(id: string): UserWithStats;
  // A banned user's API keys are refused too.
  isBanned(id: string): boolean;
  findByEmail(email: string): UserRecord;
  create(input: NewUserInput): Promise<UserRecord>;
  setRole(id: string, role: UserRole): UserRecord;
  resetPassword(id: string, password: string): Promise<UserRecord>;
  setBanned(id: string, banned: boolean): UserRecord;
  // Bans the user at once and purges the library in the background.
  delete(id: string): void;
};
