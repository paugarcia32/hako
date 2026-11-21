import type { UsersRepository } from "@hako/db";
import type { Auth } from "./auth.js";

export type AccountAdminDeps = {
  auth: Auth;
  users: UsersRepository;
};
