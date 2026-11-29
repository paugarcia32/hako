import type { UsersRepository } from "@hako/db";

export type PurgeUserHandlerDeps = {
  userId: string;
  users: UsersRepository;
};
