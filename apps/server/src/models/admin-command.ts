import type { UserRole } from "@hako/schemas";

// `email` is optional while Hako has a single user.
export type AdminCommand =
  | { kind: "help" }
  | { kind: "list-users" }
  | { kind: "reset-password"; email?: string; generate: boolean }
  | { kind: "set-role"; email: string; role: UserRole }
  | { kind: "change-email"; email?: string; newEmail: string };
