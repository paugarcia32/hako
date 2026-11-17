import type { UsersRepository } from "@hako/db";

export type SetupServiceDeps = {
  users: UsersRepository;
};
