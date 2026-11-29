import type { UserRole } from "./user-role.js";

export type UserRecord = {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  banned: boolean;
  // Banned until its library is purged.
  deleting: boolean;
  createdAt: Date;
};
