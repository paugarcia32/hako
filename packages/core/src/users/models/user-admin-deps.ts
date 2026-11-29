import type { UsersRepository } from "@hako/db";
import type { EnqueueJob } from "@hako/jobs";

export type UserAdminDeps = {
  users: UsersRepository;
  hashPassword(password: string): Promise<string>;
  // Saves a job into that user's library.
  enqueueFor(userId: string): EnqueueJob;
  now(): Date;
  newId(): string;
};
