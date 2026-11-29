import type { UserRole } from "@hako/schemas";

export const roleNames: Record<UserRole, string> = { admin: "Admin", user: "User" };

export const roleDescriptions: Record<UserRole, string> = {
  admin: "Admin: manages the users of this Hako, and has a library like everyone",
  user: "User: has their own private library",
};
