import type { UserRole } from "./user-role.js";

export type NewUser = {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  passwordHash: string;
  createdAt: Date;
};
