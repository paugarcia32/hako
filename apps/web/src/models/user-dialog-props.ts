import type { AdminUser } from "@hako/schemas";

// A dialog about one user: open while `user` is set; `onDone(true)` when it changed something.
export type UserDialogProps = { user: AdminUser | undefined; onDone(changed: boolean): void };
