import type { AdminUser } from "@hako/schemas";

export type AddUserDialogProps = {
  open: boolean;
  onOpenChange(open: boolean): void;
  onCreated(user: AdminUser): void;
};
