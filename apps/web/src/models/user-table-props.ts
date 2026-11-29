import type { AdminUser, UserRole } from "@hako/schemas";

export type UserTableProps = {
  users: AdminUser[];
  // The signed-in admin, marked "You".
  currentEmail: string;
  onSetRole(user: AdminUser, role: UserRole): void;
  onSetBanned(user: AdminUser, banned: boolean): void;
  onResetPassword(user: AdminUser): void;
  onDelete(user: AdminUser): void;
};
