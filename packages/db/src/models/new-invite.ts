import type { UserRole } from "./user-role.js";

export type NewInvite = {
  id: string;
  tokenHash: string;
  role: UserRole;
  createdBy: string;
  createdAt: Date;
  expiresAt: Date;
};
