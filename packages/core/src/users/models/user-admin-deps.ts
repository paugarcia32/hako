import type { UsersRepository } from "@hako/db";
import type { EnqueueJob } from "@hako/jobs";

export type UserAdminDeps = {
  users: UsersRepository;
  hashPassword(password: string): Promise<string>;
  // Saves a job into that user's library.
  enqueueFor(userId: string): EnqueueJob;
  // Sets up a new library: default views, scheduled jobs.
  onUserCreated(userId: string): void;
  now(): Date;
  newId(): string;
};
