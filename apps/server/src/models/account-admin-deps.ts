import type { UserAdminService } from "@hako/core/users";
import type { Auth } from "./auth.js";

export type AccountAdminDeps = {
  auth: Auth;
  users: UserAdminService;
};
