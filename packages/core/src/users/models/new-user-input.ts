import type { UserRole } from "@hako/db";

export type NewUserInput = {
  email: string;
  name: string;
  password: string;
  role: UserRole;
};
