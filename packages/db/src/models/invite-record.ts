import type { UserRole } from "./user-role.js";

export type InviteRecord = {
  id: string;
  role: UserRole;
  createdAt: Date;
  expiresAt: Date;
  usedAt?: Date;
  // The account it created, while that account exists.
  usedByEmail?: string;
};
